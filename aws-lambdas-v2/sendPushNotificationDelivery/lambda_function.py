import json
import boto3
from google.oauth2 import service_account
from google.auth.transport.requests import Request
import requests

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')
ssm = boto3.client('ssm')

# DynamoDB table for delivery app
FCM_TOKENS_TABLE = 'FCMTokensDeliveryTable'
PROJECT_ID = 'freshnfix-delivery'

def get_fcm_credentials():
    """Retrieve Firebase service account from SSM Parameter Store and get access token"""
    try:
        print(f"[FCM] Retrieving service account from SSM: /fcm/delivery-app-service-account")
        response = ssm.get_parameter(
            Name='/fcm/delivery-app-service-account',
            WithDecryption=True
        )
        # Decode from base64
        import base64
        credentials_json = json.loads(base64.b64decode(response['Parameter']['Value']).decode('utf-8'))
        
        print(f"[FCM] Service account loaded for project: {credentials_json.get('project_id')}")
        
        # Create credentials object
        credentials = service_account.Credentials.from_service_account_info(
            credentials_json,
            scopes=['https://www.googleapis.com/auth/firebase.messaging']
        )
        
        # Get access token
        credentials.refresh(Request())
        print(f"[FCM] Access token obtained successfully")
        return credentials.token
    except Exception as e:
        print(f"[FCM] ERROR retrieving credentials: {str(e)}")
        raise

def get_user_tokens(user_id):
    """Get all FCM tokens for a specific user"""
    try:
        print(f"[DynamoDB] Querying tokens for user: {user_id} from table: {FCM_TOKENS_TABLE}")
        table = dynamodb.Table(FCM_TOKENS_TABLE)
        response = table.query(
            KeyConditionExpression='userId = :uid',
            ExpressionAttributeValues={
                ':uid': user_id
            }
        )
        items = response.get('Items', [])
        print(f"[DynamoDB] Found {len(items)} token(s)")
        for i, item in enumerate(items):
            print(f"[DynamoDB] Token {i+1}: deviceId={item.get('deviceId')}, platform={item.get('platform')}, token={item.get('fcmToken')[:20]}...")
        return items
    except Exception as e:
        print(f"[DynamoDB] ERROR: {str(e)}")
        raise

def send_fcm_notification(fcm_token, title, message, data=None):
    """Send push notification via FCM v1 API"""
    try:
        print(f"[FCM] Getting access token...")
        access_token = get_fcm_credentials()
        print(f"[FCM] Access token obtained: {access_token[:20]}...")
        
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        payload = {
            'message': {
                'token': fcm_token,
                'notification': {
                    'title': title,
                    'body': message
                },
                'android': {
                    'priority': 'high',
                    'notification': {
                        'sound': 'default',
                        'channelId': 'order-updates'
                    }
                },
                'apns': {
                    'payload': {
                        'aps': {
                            'sound': 'default'
                        }
                    }
                }
            }
        }
        
        if data:
            payload['message']['data'] = data
        
        print(f"[FCM] Sending to token: {fcm_token[:20]}...")
        print(f"[FCM] Payload: {json.dumps(payload, indent=2)}")
        
        url = f'https://fcm.googleapis.com/v1/projects/{PROJECT_ID}/messages:send'
        print(f"[FCM] URL: {url}")
        
        response = requests.post(url, headers=headers, json=payload)
        
        print(f"[FCM] Response status: {response.status_code}")
        print(f"[FCM] Response body: {response.text}")
        
        if response.status_code != 200:
            print(f"[FCM] ERROR: Non-200 status code received")
            return {
                'error': True,
                'status_code': response.status_code,
                'response': response.text
            }
        
        return response.json()
    except Exception as e:
        print(f"[FCM] EXCEPTION: {str(e)}")
        import traceback
        print(f"[FCM] Traceback: {traceback.format_exc()}")
        raise

def lambda_handler(event, context):
    """
    Lambda function handler for sending push notifications to delivery staff
    
    Expected event format:
    {
        "userId": "staff123",
        "title": "New Order Assignment",
        "message": "You have been assigned a new order!",
        "data": {
            "orderId": "ORD-12345",
            "action": "view_order"
        }
    }
    """
    try:
        print(f"[Lambda] Handler invoked")
        print(f"[Lambda] Event: {json.dumps(event)}")
        
        # Parse input
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event
        
        print(f"[Lambda] Parsed body: {json.dumps(body)}")
        
        user_id = body.get('userId')
        title = body.get('title')
        message = body.get('message')
        data = body.get('data')
        
        print(f"[Lambda] userId={user_id}, title={title}, message={message}")
        
        if not user_id or not title or not message:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'success': False,
                    'error': 'Missing required fields: userId, title, message'
                })
            }
        
        # Get all tokens for this user
        tokens = get_user_tokens(user_id)
        
        if not tokens:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'success': False,
                    'error': 'No FCM tokens found for this user'
                })
            }
        
        # Send notification to all user's devices
        results = []
        for token_item in tokens:
            fcm_token = token_item['fcmToken']
            device_id = token_item['deviceId']
            
            try:
                result = send_fcm_notification(fcm_token, title, message, data)
                results.append({
                    'deviceId': device_id,
                    'success': True,
                    'result': result
                })
            except Exception as e:
                results.append({
                    'deviceId': device_id,
                    'success': False,
                    'error': str(e)
                })
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'success': True,
                'userId': user_id,
                'notificationsSent': len([r for r in results if r['success']]),
                'totalDevices': len(tokens),
                'results': results
            })
        }
        
    except Exception as e:
        print(f"[Lambda] ERROR in lambda_handler: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'success': False,
                'error': str(e)
            })
        }
