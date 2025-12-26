import json
import boto3
from decimal import Decimal

dynamodb = boto3.resource('dynamodb')
staff_table = dynamodb.Table('Staff')
user_profiles_table = dynamodb.Table('UserProfilesTable')

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Update staff member details (name, email) and sync with UserProfilesTable.
    Can be called by admin or by the staff member themselves.
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Parse request body
        body = json.loads(event.get('body', '{}'))
        
        phone_number = body.get('phoneNumber')
        name = body.get('name')
        email = body.get('email')
        role = body.get('role')
        user_id = body.get('userId')
        updated_by = body.get('updatedBy', 'system')
        
        if not phone_number:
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
        
        # Get existing staff record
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
        
        existing_staff = staff_response['Item']
        existing_user_id = existing_staff.get('userId')
        
        # Build update expression dynamically
        update_expressions = []
        expression_values = {}
        expression_names = {}
        
        if name:
            update_expressions.append('#name = :name')
            expression_values[':name'] = name
            expression_names['#name'] = 'name'
        
        if email:
            update_expressions.append('email = :email')
            expression_values[':email'] = email
        
        if role:
            update_expressions.append('#role = :role')
            expression_values[':role'] = role
            expression_names['#role'] = 'role'
        
        if user_id:
            update_expressions.append('userId = :userId')
            expression_values[':userId'] = user_id
        
        if not update_expressions:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'No fields to update'
                })
            }
        
        # Update Staff table
        update_expression = 'SET ' + ', '.join(update_expressions)
        
        staff_update_params = {
            'Key': {'phoneNumber': phone_number},
            'UpdateExpression': update_expression,
            'ExpressionAttributeValues': expression_values,
            'ReturnValues': 'ALL_NEW'
        }
        
        if expression_names:
            staff_update_params['ExpressionAttributeNames'] = expression_names
        
        staff_result = staff_table.update_item(**staff_update_params)
        updated_staff = staff_result.get('Attributes', {})
        
        # Sync with UserProfilesTable if userId is available
        sync_user_id = user_id or existing_user_id
        if sync_user_id and (name or email):
            try:
                user_update_expressions = []
                user_expression_values = {}
                user_expression_names = {}
                
                if name:
                    user_update_expressions.append('#name = :name')
                    user_expression_values[':name'] = name
                    user_expression_names['#name'] = 'name'
                
                if email:
                    user_update_expressions.append('email = :email')
                    user_expression_values[':email'] = email
                
                if user_update_expressions:
                    user_update_expression = 'SET ' + ', '.join(user_update_expressions)
                    
                    user_update_params = {
                        'Key': {'userId': sync_user_id},
                        'UpdateExpression': user_update_expression,
                        'ExpressionAttributeValues': user_expression_values,
                        'ReturnValues': 'ALL_NEW'
                    }
                    
                    if user_expression_names:
                        user_update_params['ExpressionAttributeNames'] = user_expression_names
                    
                    user_profiles_table.update_item(**user_update_params)
                    print(f"Synced details to UserProfilesTable for userId: {sync_user_id}")
            except Exception as sync_error:
                print(f"Warning: Failed to sync with UserProfilesTable: {str(sync_error)}")
                # Continue anyway - staff table update succeeded
        
        print(f"Staff member {phone_number} updated successfully")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': 'Staff details updated successfully',
                'staff': updated_staff,
                'synced': sync_user_id is not None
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
                'error': 'Failed to update staff details',
                'message': str(e)
            })
        }
