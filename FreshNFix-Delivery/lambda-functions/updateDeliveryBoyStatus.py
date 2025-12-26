import json
import boto3
from decimal import Decimal

dynamodb = boto3.resource('dynamodb')
staff_table = dynamodb.Table('Staff')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Toggle delivery boy's active/inactive status.
    Allows delivery boys to mark themselves available or unavailable for assignments.
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        
        phone_number = body.get('phoneNumber')
        is_active = body.get('isActive')
        
        if phone_number is None:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required field: phoneNumber'
                })
            }
        
        if is_active is None:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required field: isActive (boolean)'
                })
            }
        
        # Verify the staff member exists
        staff_response = staff_table.get_item(Key={'phoneNumber': phone_number})
        
        if 'Item' not in staff_response:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Staff member not found'
                })
            }
        
        staff_member = staff_response['Item']
        
        # Verify they are delivery personnel
        if staff_member.get('role') != 'delivery':
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Only delivery personnel can update active status'
                })
            }
        
        # Update the active status
        update_response = staff_table.update_item(
            Key={'phoneNumber': phone_number},
            UpdateExpression='SET isActive = :active',
            ExpressionAttributeValues={
                ':active': is_active
            },
            ReturnValues='ALL_NEW'
        )
        
        updated_staff = update_response.get('Attributes', {})
        
        status_text = 'active' if is_active else 'inactive'
        print(f"Delivery boy {staff_member.get('name')} marked as {status_text}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': f'Status updated to {status_text}',
                'staff': updated_staff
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
                'error': 'Failed to update status',
                'message': str(e)
            })
        }
