from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.hashers import check_password
from subscriptions.models import Subscription
from plans.models import PlanFeature, Plan

from .models import User


class UserSerializer(serializers.ModelSerializer):
    plan = serializers.SerializerMethodField()
    features = serializers.SerializerMethodField()

        
    def get_plan(self, obj):
        subscription = Subscription.objects.filter(
            user=obj,
            status="active",
        ).order_by("-start_date", "-id").first()
    
        if subscription:
            return subscription.plan.name
    
        return "free"


       
    def get_features(self, obj):
        subscription = Subscription.objects.filter(
            user=obj,
            status="active",
        ).order_by("-start_date", "-id").first()
    
        if subscription:
            plan = subscription.plan
        else:
            plan = Plan.objects.filter(name__iexact="free").first()
    
        if not plan:
            return []
    
        return list(
            PlanFeature.objects.filter(
                plan=plan,
            ).values_list(
                "feature__name",
                flat=True,
            )
        )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'role',
            'status',
            'plan',
            'features'
        ]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    username_field = 'email'

    def validate(self, attrs):

        email = attrs.get('email')
        password = attrs.get('password')

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                'Invalid email or password.'
            )

        if user.status != 'active':
            raise serializers.ValidationError(
                'User is not active.'
            )

        if not check_password(password, user.password):
            raise serializers.ValidationError(
                'Invalid email or password.'
            )

        refresh = RefreshToken.for_user(user)

        refresh['user_id'] = user.id
        refresh['email'] = user.email
        refresh['role'] = user.role

        access = refresh.access_token

        access['user_id'] = user.id
        access['email'] = user.email
        access['role'] = user.role

        return {
            'refresh': str(refresh),
            'access': str(access),
        }