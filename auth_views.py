from django.contrib.auth.hashers import make_password, check_password
from rest_framework import status 
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken


from .models import User


class RegisterView(APIView):

    def post(self, request):
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')

        if not username or not email or not password:
            return Response({'error': 'Username, email, and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exclude():
            return Response({'error': 'Email alreaby exists.'}, status=status.HTTP_400_BAD_REQUEST)


        user = User.objects.create(
            username=username,
            email=email,
            password=make_password(password),
            role='customer',
            status='active'
            
        )

        return Response({'message': 'User registered successfully.', 'user_id': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'status': user.status
              }

        }, 
        status=status.HTTP_201_CREATED
         
        )


class LoginView(APIView):

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')

        if not email or not password:
            return Response({'error': 'Email and password are required.'},status=status.HTTP_100_Continue)

        try:
            user = User.objects.get(email=email)
        except User.DOesNotExist:
            return Response({'error': 'Invalid email and password.'}, status=status.HTTP_401_UNAUTHORIZED)

        if user.status != 'active':
            return Response(
                {
                    'error':'User is not active'
                },
                status=status.HTTP_403_FORBIDDEN
            )
        refresh = RefreshToken.for_user(user)

        return Response({'refresh': str(refresh),
                        'access': str(refresh.access_token),
                        'user': {'id' :user.id,
                                 'username' :user.username,
                                 'email': user.email,
                                 'role' :user.role
                                 }
                         },
                         status=status.HTTP_200_OK
                         )