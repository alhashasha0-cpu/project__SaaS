
import requests
from django.conf import settings


def create_invoice(amount, customer_name, customer_email):
    url = f"{settings.MYFATOORAH_BASE_URL}/v2/SendPayment"

    headers = {
        "Authorization": f"Bearer {settings.MYFATOORAH_API_KEY}",
        "Content-Type": "application/json",
    }

    data = {
        "NotificationOption": "Lnk",
        "InvoiceValue": amount,
        "CustomerName": customer_name,
        "CustomerEmail": customer_email,
        "DisplayCurrencyIso": "USD",
        "WebhookUrl": (
            "https://thereafter-covered-columns-bookmark.trycloudflare.com"
            "/api/payments/webhook/"
        ),
        "CallBackUrl": (
            "https://thereafter-covered-columns-bookmark.trycloudflare.com"
            "/api/payments/success/"
        ),
        "ErrorUrl": (
            "https://thereafter-covered-columns-bookmark.trycloudflare.com"
            "/api/payments/error/"
        ),
    }

    response = requests.post(
        url,
        json=data,
        headers=headers,
    )

    print("STATUS:", response.status_code)
    print("RESPONSE:", response.text)

    return response.text


def initiate_payment(amount):
    url = f"{settings.MYFATOORAH_BASE_URL}/v2/InitiatePayment"

    headers = {
        "Authorization": f"Bearer {settings.MYFATOORAH_API_KEY}",
        "Content-Type": "application/json",
    }

    data = {
        "InvoiceAmount": amount,
        "CurrencyIso": "USD",
    }

    response = requests.post(
        url,
        json=data,
        headers=headers,
    )

    print("INITIATE STATUS:", response.status_code)
    print("INITIATE RESPONSE:", response.text)

    return response.json()


def execute_payment(amount, payment_method_id):
    url = f"{settings.MYFATOORAH_BASE_URL}/v2/ExecutePayment"

    headers = {
        "Authorization": f"Bearer {settings.MYFATOORAH_API_KEY}",
        "Content-Type": "application/json",
    }

    data = {
        "InvoiceValue": amount,
        "PaymentMethodId": payment_method_id,
        "CustomerName": "Test Customer",
        "CustomerEmail": "test@example.com",
        "CallBackUrl": (
            "https://thereafter-covered-columns-bookmark.trycloudflare.com"
            "/api/payments/success/"
        ),
        "ErrorUrl": (
            "https://thereafter-covered-columns-bookmark.trycloudflare.com"
            "/api/payments/error/"
        ),
        "DisplayCurrencyIso": "USD",
    }

    response = requests.post(
        url,
        json=data,
        headers=headers,
    )

    print("EXECUTE STATUS:", response.status_code)
    print("EXECUTE RESPONSE:", response.text)

    return response.json()


def get_payment_details(payment_id):
    url = (
        f"{settings.MYFATOORAH_BASE_URL}"
        f"/v3/payments/{payment_id}"
    )

    headers = {
        "Authorization": f"Bearer {settings.MYFATOORAH_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    response = requests.get(
        url,
        headers=headers,
    )

    print("PAYMENT DETAILS STATUS:", response.status_code)
    print("PAYMENT DETAILS RESPONSE:", response.text)

    return response.json()