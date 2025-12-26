import json
import boto3
import os
from decimal import Decimal

# Initialize AWS clients
cognito_client = boto3.client('cognito-idp')
dynamodb = boto3.resource('dynamodb')

# Get environment variables
USER_POOL_ID = os.environ.get('USER_POOL_ID', 'ap-south-1_F2GDFJHrk')
USER_PROFILES_TABLE = os.environ.get('USER_PROFILES_TABLE', 'UserProfilesTable')

# Initialize DynamoDB table
user_profiles_table = dynamodb.Table(USER_PROFILES_TABLE)

def lambda_handler(event, context):
    """
    Check if a user exists in Cognito by phone number
    Also fetch additional details from UserProfilesTable if available
    """
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        phone_number = body.get('phoneNumber')
        
        if not phone_number:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({
                    'success': False,
                    'message': 'Phone number is required'
                })
            }
        
        # Ensure phone number has +91 prefix
        if not phone_number.startswith('+'):
            phone_number = f'+91{phone_number}'
        
        print(f"Checking user with phone number: {phone_number}")
        
        # Search for user in Cognito by phone_number attribute
        try:
            response = cognito_client.list_users(
                UserPoolId=USER_POOL_ID,
                Filter=f'phone_number = "{phone_number}"',
                Limit=1
            )
            
            users = response.get('Users', [])
            
            if not users:
                return {
                    'statusCode': 200,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                    },
                    'body': json.dumps({
                        'success': True,
                        'userExists': False,
                        'message': 'User not found in Cognito'
                    })
                }
            
            # User found in Cognito
            user = users[0]
            user_sub = user['Username']  # This is the userId (sub)
            
            # Extract basic attributes from Cognito
            attributes = {attr['Name']: attr['Value'] for attr in user.get('Attributes', [])}
            
            user_data = {
                'userId': user_sub,
                'phoneNumber': attributes.get('phone_number', phone_number),
                'name': attributes.get('name', ''),
                'email': attributes.get('email', ''),
                'phoneNumberVerified': attributes.get('phone_number_verified', 'false') == 'true'
            }
            
            # Try to fetch additional details from UserProfilesTable
            try:
                profile_response = user_profiles_table.get_item(
                    Key={'userId': user_sub}
                )
                
                if 'Item' in profile_response:
                    profile = profile_response['Item']
                    
                    # Override with profile data if available
                    if profile.get('name'):
                        user_data['name'] = profile['name']
                    if profile.get('email'):
                        user_data['email'] = profile['email']
                    
                    # Add additional profile information
                    user_data['hasProfile'] = True
                    user_data['profileImageUrl'] = profile.get('profileImageUrl', '')
                    
                    print(f"✅ Found profile data for user {user_sub}")
                else:
                    user_data['hasProfile'] = False
                    print(f"ℹ️ No profile data found for user {user_sub}")
                    
            except Exception as profile_error:
                print(f"⚠️ Error fetching profile: {str(profile_error)}")
                user_data['hasProfile'] = False
            
            print(f"User found: {user_data['name']} ({user_data['phoneNumber']})")
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({
                    'success': True,
                    'userExists': True,
                    'user': user_data
                })
            }
            
        except cognito_client.exceptions.UserNotFoundException:
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({
                    'success': True,
                    'userExists': False,
                    'message': 'User not found in Cognito'
                })
            }
            
    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'success': False,
                'message': f'Internal server error: {str(e)}'
            })
        }
