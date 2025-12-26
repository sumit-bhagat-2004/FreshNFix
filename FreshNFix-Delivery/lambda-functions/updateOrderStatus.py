import json
import boto3
from decimal import Decimal
from datetime import datetime

dynamodb = boto3.resource('dynamodb')
orders_table = dynamodb.Table('OrdersTable')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Update order status and add to status history.
    Used by delivery boys and admins to change order status.
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        
        # Get orderId from path parameters if available, otherwise from body
        path_params = event.get('pathParameters', {})
        order_id = path_params.get('orderId') or body.get('orderId')
        
        user_id = body.get('userId')
        new_status = body.get('orderStatus')
        remarks = body.get('remarks', '')
        updated_by = body.get('updatedBy', 'system')
        
        if not all([user_id, order_id, new_status]):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: userId, orderId, orderStatus'
                })
            }
        
        # Validate status
        valid_statuses = [
            'confirmed', 
            'preparing', 
            'delivery_partner_assigned',
            'picked_up_from_inventory',
            'out_for_delivery', 
            'delivered', 
            'cancelled'
        ]
        if new_status not in valid_statuses:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'
                })
            }
        
        # Validate cancellation remarks
        if new_status == 'cancelled' and not remarks:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Remarks are required when cancelling an order'
                })
            }
        
        # Create status history event
        timestamp = int(datetime.now().timestamp())
        status_message = remarks if remarks else f'Order status changed to {new_status.replace("_", " ")}'
        
        # Build update expression - conditionally add remarks field
        update_expression = '''
            SET #status = :status,
                statusHistory = list_append(if_not_exists(statusHistory, :empty_list), :new_event),
                updatedBy = :updatedBy,
                updatedAt = :updatedAt
        '''
        
        expression_values = {
            ':status': new_status,
            ':empty_list': [],
            ':new_event': [{
                'status': new_status,
                'timestamp': timestamp,
                'message': status_message
            }],
            ':updatedBy': updated_by,
            ':updatedAt': timestamp
        }
        
        # Add remarks to order if provided
        if remarks:
            update_expression += ', remarks = :remarks'
            expression_values[':remarks'] = remarks
        
        # Update order with new status and add to history
        update_response = orders_table.update_item(
            Key={
                'userId': user_id,
                'orderId': order_id
            },
            UpdateExpression=update_expression,
            ExpressionAttributeNames={
                '#status': 'orderStatus'
            },
            ExpressionAttributeValues=expression_values,
            ReturnValues='ALL_NEW'
        )
        
        updated_order = update_response.get('Attributes', {})
        
        print(f"Order {order_id} status updated to {new_status}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': 'Order status updated successfully',
                'order': updated_order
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
                'error': 'Failed to update order status',
                'message': str(e)
            })
        }
