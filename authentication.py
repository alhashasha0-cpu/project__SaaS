from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed

from .models import User 

class CustomJWTAuthentication(JWTAuthentication):

    def get_user(self, validated_token):
        user_id = validated_token.get('user_id')

        if not user_id:
            raise AuthenticationFailed('token contained no user_id')

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise AuthenticationFailed('User not found')

        if user.status != 'active':
            raise AuthenticationFailed('User is not active')
        
        return user