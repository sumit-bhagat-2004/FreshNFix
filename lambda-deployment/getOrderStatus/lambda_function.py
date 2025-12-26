import json
import boto3
import os
from decimal import Decimal

# Helper class to convert DynamoDB's Decimal to JSON-serializable float or int
class DecimalEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal):
            if o % 1 == 0:
                return int(o)
            else:
                return float(o)
        return super(DecimalEncoder, self).default(o)

dynamodb = boto3.resource('dynamodb')

# --- Table names ---
ORDERS_TABLE_NAME = 'OrdersTable'
STAFF_TABLE_NAME = 'Staff'
orders_table = dynamodb.Table(ORDERS_TABLE_NAME)
staff_table = dynamodb.Table(STAFF_TABLE_NAME)

def lambda_handler(event, context):
    try:
        query_params = event.get('queryStringParameters', {})
        user_id = query_params.get('userId')
        order_id = query_params.get('orderId')

        if not user_id or not order_id:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'userId and orderId are required'})
            }

        # Fetch order data including delivery location and assigned delivery boy info
        response = orders_table.get_item(
            Key={
                'userId': user_id,
                'orderId': order_id
            },
            ProjectionExpression='orderId, orderStatus, statusHistory, address, deliveryLocation, '
                                'assignedDeliveryBoyPhone, assignedDeliveryBoyName, '
                                'assignedDeliveryBoyId, locationUpdatedAt'
        )
        
        item = response.get('Item')
        
        if not item:
            return {
                'statusCode': 404,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Order not found'})
            }

        # Get delivery location from order (if available)
        driver_location = item.get('deliveryLocation')
        if not driver_location:
            # Default location if not yet updated (order origin/restaurant location)
            driver_location = None
        
        item['driverLocation'] = driver_location
        
        # Fetch real delivery boy details from Staff table
        assigned_driver = None
        delivery_boy_phone = item.get('assignedDeliveryBoyPhone')
        
        if delivery_boy_phone:
            try:
                staff_response = staff_table.get_item(
                    Key={'phoneNumber': delivery_boy_phone},
                    ProjectionExpression='phoneNumber, #n, userId, email, #r',
                    ExpressionAttributeNames={
                        '#n': 'name',
                        '#r': 'role'
                    }
                )
                
                staff_member = staff_response.get('Item')
                
                if staff_member and staff_member.get('role') == 'delivery':
                    # Build assigned driver object with real data
                    assigned_driver = {
                        'id': staff_member.get('userId', 'N/A'),
                        'name': staff_member.get('name', 'Unknown'),
                        'phone': staff_member.get('phoneNumber', ''),
                        'rating': 4.5,  # Default rating - can be fetched from reviews table later
                        'vehicle': {
                            'type': 'motorcycle',  # Default - can be added to Staff table
                            'licensePlate': 'N/A'  # Can be added to Staff table
                        }
                    }
            except Exception as e:
                print(f"Error fetching delivery boy details: {str(e)}")
                # If fetch fails, use basic info from order
                assigned_driver = {
                    'id': item.get('assignedDeliveryBoyId', 'N/A'),
                    'name': item.get('assignedDeliveryBoyName', 'Unknown'),
                    'phone': delivery_boy_phone,
                    'rating': 4.5,
                    'vehicle': {
                        'type': 'motorcycle',
                        'licensePlate': 'N/A'
                    }
                }
        
        item['assignedDriver'] = assigned_driver
        
        # Clean up - remove internal tracking fields from response
        item.pop('assignedDeliveryBoyPhone', None)
        item.pop('assignedDeliveryBoyName', None)
        item.pop('assignedDeliveryBoyId', None)
        item.pop('locationUpdatedAt', None)

        # Return the status fields + address + driver info
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps(item, cls=DecimalEncoder)
        }

    except Exception as e:
        print(f"Error: {e}")
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'An unexpected error occurred: {str(e)}'})
        }