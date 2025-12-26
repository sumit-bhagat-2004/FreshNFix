import json
import boto3
from decimal import Decimal

dynamodb = boto3.resource('dynamodb')
orders_table = dynamodb.Table('OrdersTable')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Get delivery location and order tracking information
    Used by customers to track their delivery in real-time
    """
    try:
        # Get orderId from path parameters
        path_params = event.get('pathParameters') or {}
        order_id = path_params.get('orderId')
        
        if not order_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({
                    'error': 'Missing required parameter: orderId'
                })
            }
        
        # Get order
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
        
        # Build tracking response
        tracking_data = {
            'orderId': order_id,
            'orderStatus': order.get('orderStatus'),
            'deliveryLocation': order.get('deliveryLocation'),
            'address': order.get('address'),
            'assignedDeliveryBoy': {
                'id': order.get('assignedDeliveryBoyId'),
                'name': order.get('assignedDeliveryBoyName'),
                'phone': order.get('assignedDeliveryBoyPhone')
            } if order.get('assignedDeliveryBoyId') else None,
            'estimatedDeliveryTime': order.get('estimatedDeliveryTime'),
            'statusHistory': order.get('statusHistory', [])
        }
        
        print(f"📍 Tracking data retrieved for order {order_id}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps(tracking_data, default=decimal_default)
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
                'error': 'Failed to get tracking information',
                'message': str(e)
            })
        }
