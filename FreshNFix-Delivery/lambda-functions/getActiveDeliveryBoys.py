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
    Fetch all active delivery boys from Staff table.
    Returns list of delivery personnel with isActive=true.
    """
    print(f"Event: {json.dumps(event)}")
    
    try:
        # Scan Staff table with filter for active delivery boys
        response = staff_table.scan(
            FilterExpression='#role = :role1 AND #isActive = :active',
            ExpressionAttributeNames={
                '#role': 'role',
                '#isActive': 'isActive'
            },
            ExpressionAttributeValues={
                ':role1': 'delivery',
                ':active': True
            }
        )
        
        delivery_boys = response.get('Items', [])
        
        # Handle pagination if there are many delivery boys
        while 'LastEvaluatedKey' in response:
            response = staff_table.scan(
                FilterExpression='#role = :role1 AND #isActive = :active',
                ExpressionAttributeNames={
                    '#role': 'role',
                    '#isActive': 'isActive'
                },
                ExpressionAttributeValues={
                    ':role1': 'delivery',
                    ':active': True
                },
                ExclusiveStartKey=response['LastEvaluatedKey']
            )
            delivery_boys.extend(response.get('Items', []))
        
        print(f"Found {len(delivery_boys)} active delivery boys")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,Authorization',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'deliveryBoys': delivery_boys,
                'count': len(delivery_boys)
            }, default=decimal_default)
        }
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Failed to fetch delivery boys',
                'message': str(e)
            })
        }
