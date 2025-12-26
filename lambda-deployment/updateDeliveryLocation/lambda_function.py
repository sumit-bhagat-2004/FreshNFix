import json
import boto3
import os
from decimal import Decimal
from datetime import datetime

# Helper class to convert DynamoDB's Decimal to JSON-serializable
class DecimalEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal):
            return int(o) if o % 1 == 0 else float(o)
        return super(DecimalEncoder, self).default(o)

dynamodb = boto3.resource('dynamodb')
ORDERS_TABLE = dynamodb.Table('OrdersTable')

def lambda_handler(event, context):
    """
    Updates the delivery boy's current location for an assigned order.
    
    Expected body:
    {
        "orderId": "string",
        "userId": "string",
        "phoneNumber": "string",  # Delivery boy phone
        "latitude": number,
        "longitude": number
    }
    """
    try:
        # Parse body
        if isinstance(event.get('body'), str):
            body = json.loads(event['body'])
        else:
            body = event.get('body', {})
        
        order_id = body.get('orderId')
        user_id = body.get('userId')
        phone_number = body.get('phoneNumber')
        latitude = body.get('latitude')
        longitude = body.get('longitude')
        
        # Validate required fields
        if not all([order_id, user_id, phone_number, latitude, longitude]):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'orderId, userId, phoneNumber, latitude, and longitude are required'
                })
            }
        
        # Validate latitude and longitude ranges
        try:
            lat = float(latitude)
            lon = float(longitude)
            
            if not (-90 <= lat <= 90):
                raise ValueError("Latitude must be between -90 and 90")
            if not (-180 <= lon <= 180):
                raise ValueError("Longitude must be between -180 and 180")
                
        except (TypeError, ValueError) as e:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Invalid coordinates: {str(e)}'
                })
            }
        
        # Check if order exists and is assigned to this delivery boy
        response = ORDERS_TABLE.get_item(
            Key={
                'userId': user_id,
                'orderId': order_id
            },
            ProjectionExpression='orderId, assignedDeliveryBoyPhone, orderStatus'
        )
        
        order = response.get('Item')
        
        if not order:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({'error': 'Order not found'})
            }
        
        # Verify the delivery boy is assigned to this order
        if order.get('assignedDeliveryBoyPhone') != phone_number:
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
        
        # Only update location if order is in active delivery status
        order_status = order.get('orderStatus', '').lower()
        if order_status not in ['out_for_delivery', 'picked_up_from_inventory']:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Cannot update location for order with status: {order_status}'
                })
            }
        
        # Update the delivery location in OrdersTable
        timestamp = int(datetime.utcnow().timestamp())
        
        update_response = ORDERS_TABLE.update_item(
            Key={
                'userId': user_id,
                'orderId': order_id
            },
            UpdateExpression='SET deliveryLocation = :location, locationUpdatedAt = :timestamp',
            ExpressionAttributeValues={
                ':location': {
                    'latitude': Decimal(str(lat)),
                    'longitude': Decimal(str(lon))
                },
                ':timestamp': timestamp
            },
            ReturnValues='ALL_NEW'
        )
        
        updated_order = update_response.get('Attributes', {})
        
        print(f"Location updated for order {order_id}: ({lat}, {lon})")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Location updated successfully',
                'orderId': order_id,
                'location': {
                    'latitude': lat,
                    'longitude': lon
                },
                'timestamp': timestamp
            }, cls=DecimalEncoder)
        }
        
    except Exception as e:
        print(f"Error updating location: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Internal server error',
                'details': str(e)
            })
        }
