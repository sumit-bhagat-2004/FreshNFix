import json
import boto3
import time
from decimal import Decimal

dynamodb = boto3.resource('dynamodb')
orders_table = dynamodb.Table('OrdersTable')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Update delivery location for real-time tracking
    Stores GPS coordinates, speed, and heading in OrdersTable
    """
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        
        order_id = body.get('orderId')
        delivery_boy_phone = body.get('deliveryBoyPhone')
        latitude = body.get('latitude')
        longitude = body.get('longitude')
        speed = body.get('speed', 0)
        heading = body.get('heading', 0)
        
        if not all([order_id, delivery_boy_phone, latitude, longitude]):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: orderId, deliveryBoyPhone, latitude, longitude'
                })
            }
        
        # Verify order exists and delivery boy is assigned
        order_response = orders_table.get_item(
            Key={
                'orderId': order_id
            }
        )
        
        if 'Item' not in order_response:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Order not found'
                })
            }
        
        order = order_response['Item']
        
        # Verify this delivery boy is assigned to this order
        if order.get('assignedDeliveryBoyPhone') != delivery_boy_phone:
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'You are not assigned to this order'
                })
            }
        
        # Only allow location updates for out_for_delivery status
        if order.get('orderStatus') != 'out_for_delivery':
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Location can only be updated for orders out for delivery'
                })
            }
        
        # Update order with delivery location
        timestamp = int(time.time())
        
        orders_table.update_item(
            Key={'orderId': order_id},
            UpdateExpression='SET deliveryLocation = :location',
            ExpressionAttributeValues={
                ':location': {
                    'latitude': Decimal(str(latitude)),
                    'longitude': Decimal(str(longitude)),
                    'timestamp': timestamp,
                    'speed': Decimal(str(speed)),
                    'heading': Decimal(str(heading))
                }
            }
        )
        
        print(f"✅ Location updated for order {order_id}: ({latitude}, {longitude})")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': 'Location updated successfully',
                'orderId': order_id,
                'location': {
                    'latitude': float(latitude),
                    'longitude': float(longitude),
                    'timestamp': timestamp,
                    'speed': float(speed),
                    'heading': float(heading)
                }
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
                'error': 'Failed to update location',
                'message': str(e)
            })
        }
