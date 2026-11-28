from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import UserViewSet, RegisterView, ChangePasswordView

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path(
        'change-password/',
        ChangePasswordView.as_view(),
        name='change-password',
    ),
    *router.urls,
]