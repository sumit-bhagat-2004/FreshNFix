import json
import boto3
from decimal import Decimal
from datetime import datetime

dynamodb = boto3.resource('dynamodb')
orders_table = dynamodb.Table('OrdersTable')
staff_table = dynamodb.Table('Staff')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Assign an order to a delivery boy.
    - Updates order with delivery boy details
    - Changes order status to 'delivery_partner_assigned'
    - Adds order to delivery boy's assignedOrders list
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        
        user_id = body.get('userId')
        order_id = body.get('orderId')
        delivery_boy_phone = body.get('deliveryBoyPhone')
        assigned_by = body.get('assignedBy', 'admin')
        
        if not all([user_id, order_id, delivery_boy_phone]):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: userId, orderId, deliveryBoyPhone'
                })
            }
        
        # 1. Fetch delivery boy details from Staff table
        staff_response = staff_table.get_item(Key={'phoneNumber': delivery_boy_phone})
        
        if 'Item' not in staff_response:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Delivery boy not found'
                })
            }
        
        delivery_boy = staff_response['Item']
        
        # Check if delivery boy is active
        if not delivery_boy.get('isActive', False):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Delivery boy is not active'
                })
            }
        
        # Check if delivery boy has delivery role
        if delivery_boy.get('role') != 'delivery':
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'User is not a delivery personnel'
                })
            }
        
        # 2. Update order with delivery boy details and status
        timestamp = int(datetime.now().timestamp())
        
        update_response = orders_table.update_item(
            Key={
                'userId': user_id,
                'orderId': order_id
            },
            UpdateExpression='''
                SET #status = :status,
                    assignedDeliveryBoyId = :deliveryBoyId,
                    assignedDeliveryBoyName = :deliveryBoyName,
                    assignedDeliveryBoyPhone = :deliveryBoyPhone,
                    assignedAt = :assignedAt,
                    assignedBy = :assignedBy,
                    statusHistory = list_append(if_not_exists(statusHistory, :empty_list), :new_event)
            ''',
            ExpressionAttributeNames={
                '#status': 'orderStatus'
            },
            ExpressionAttributeValues={
                ':status': 'delivery_partner_assigned',
                ':deliveryBoyId': delivery_boy.get('userId', ''),
                ':deliveryBoyName': delivery_boy.get('name', 'Unknown'),
                ':deliveryBoyPhone': delivery_boy_phone,
                ':assignedAt': timestamp,
                ':assignedBy': assigned_by,
                ':empty_list': [],
                ':new_event': [{
                    'status': 'delivery_partner_assigned',
                    'timestamp': timestamp,
                    'message': f"Order assigned to {delivery_boy.get('name', 'delivery partner')}"
                }]
            },
            ReturnValues='ALL_NEW'
        )
        
        updated_order = update_response.get('Attributes', {})
        
        # 3. Add order to delivery boy's assignedOrders list
        staff_table.update_item(
            Key={'phoneNumber': delivery_boy_phone},
            UpdateExpression='SET assignedOrders = list_append(if_not_exists(assignedOrders, :empty_list), :order)',
            ExpressionAttributeValues={
                ':empty_list': [],
                ':order': [{
                    'orderId': order_id,
                    'userId': user_id,
                    'assignedAt': timestamp
                }]
            }
        )
        
        print(f"Order {order_id} assigned to {delivery_boy.get('name')}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': 'Order assigned successfully',
                'order': updated_order,
                'deliveryBoy': {
                    'id': delivery_boy.get('userId', ''),
                    'name': delivery_boy.get('name', ''),
                    'phone': delivery_boy_phone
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
                'error': 'Failed to assign order',
                'message': str(e)
            })
        }
