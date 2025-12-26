import json
import boto3
from decimal import Decimal
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource('dynamodb')
orders_table = dynamodb.Table('OrdersTable')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Fetch orders assigned to a specific delivery boy.
    Returns all orders where assignedDeliveryBoyPhone matches the provided phone number.
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Get phone number from query parameters or body
        query_params = event.get('queryStringParameters') or {}
        phone_number = query_params.get('phoneNumber')
        
        # Fallback to body if not in query params
        if not phone_number:
            body = json.loads(event.get('body', '{}'))
            phone_number = body.get('phoneNumber')
        
        if not phone_number:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required parameter: phoneNumber'
                })
            }
        
        print(f"Fetching orders for delivery boy: {phone_number}")
        
        # Scan orders table with filter for assigned delivery boy
        # Note: This requires a scan. For better performance, consider adding a GSI on assignedDeliveryBoyPhone
        response = orders_table.scan(
            FilterExpression=Attr('assignedDeliveryBoyPhone').eq(phone_number)
        )
        
        orders = response.get('Items', [])
        
        # Handle pagination if there are many orders
        while 'LastEvaluatedKey' in response:
            response = orders_table.scan(
                FilterExpression=Attr('assignedDeliveryBoyPhone').eq(phone_number),
                ExclusiveStartKey=response['LastEvaluatedKey']
            )
            orders.extend(response.get('Items', []))
        
        # Sort orders by orderDate descending (most recent first)
        orders.sort(key=lambda x: x.get('orderDate', 0), reverse=True)
        
        print(f"Found {len(orders)} orders for delivery boy {phone_number}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'orders': orders,
                'count': len(orders)
            }, default=decimal_default)
        }
        
    except Exception as e:
        print(f"Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Failed to fetch orders',
                'message': str(e)
            })
        }
