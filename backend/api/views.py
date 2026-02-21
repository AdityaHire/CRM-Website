from django.utils import timezone
from django.db.models import Sum, Count, Q
from rest_framework import viewsets, generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
import datetime

from .models import Contact, Company, Deal, Task, Note
from .serializers import (
    UserSerializer, UserProfileSerializer,
    ContactSerializer, CompanySerializer,
    DealSerializer, TaskSerializer, NoteSerializer,
)


# ── Auth ──────────────────────────────────────────────────────────────────────

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserProfileSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user


# ── Owned ViewSet mixin ───────────────────────────────────────────────────────

class OwnedModelViewSet(viewsets.ModelViewSet):
    """Restrict queryset to objects owned by the requesting user."""

    def get_queryset(self):
        return super().get_queryset().filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


# ── Company ───────────────────────────────────────────────────────────────────

class CompanyViewSet(OwnedModelViewSet):
    from .models import Company
    from .serializers import CompanySerializer
    queryset = Company.objects.all()
    serializer_class = CompanySerializer

    def get_queryset(self):
        qs = Company.objects.filter(owner=self.request.user)
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(industry__icontains=search))
        return qs


# ── Contact ───────────────────────────────────────────────────────────────────

class ContactViewSet(OwnedModelViewSet):
    queryset = Contact.objects.all()
    serializer_class = ContactSerializer

    def get_queryset(self):
        qs = Contact.objects.filter(owner=self.request.user)
        search = self.request.query_params.get('search')
        status_filter = self.request.query_params.get('status')
        company_id = self.request.query_params.get('company')
        if search:
            qs = qs.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(email__icontains=search)
            )
        if status_filter:
            qs = qs.filter(status=status_filter)
        if company_id:
            qs = qs.filter(company_id=company_id)
        return qs


# ── Deal ──────────────────────────────────────────────────────────────────────

class DealViewSet(OwnedModelViewSet):
    queryset = Deal.objects.all()
    serializer_class = DealSerializer

    def get_queryset(self):
        qs = Deal.objects.filter(owner=self.request.user)
        search = self.request.query_params.get('search')
        stage = self.request.query_params.get('stage')
        if search:
            qs = qs.filter(Q(title__icontains=search))
        if stage:
            qs = qs.filter(stage=stage)
        return qs


# ── Task ──────────────────────────────────────────────────────────────────────

class TaskViewSet(OwnedModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer

    def get_queryset(self):
        qs = Task.objects.filter(owner=self.request.user)
        task_status = self.request.query_params.get('status')
        priority = self.request.query_params.get('priority')
        if task_status:
            qs = qs.filter(status=task_status)
        if priority:
            qs = qs.filter(priority=priority)
        return qs


# ── Note ──────────────────────────────────────────────────────────────────────

class NoteViewSet(OwnedModelViewSet):
    queryset = Note.objects.all()
    serializer_class = NoteSerializer

    def get_queryset(self):
        qs = Note.objects.filter(owner=self.request.user)
        contact_id = self.request.query_params.get('contact')
        deal_id = self.request.query_params.get('deal')
        company_id = self.request.query_params.get('company')
        if contact_id:
            qs = qs.filter(contact_id=contact_id)
        if deal_id:
            qs = qs.filter(deal_id=deal_id)
        if company_id:
            qs = qs.filter(company_id=company_id)
        return qs


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardView(APIView):
    def get(self, request):
        user = request.user
        today = timezone.now().date()
        week_ahead = today + datetime.timedelta(days=7)

        contacts = Contact.objects.filter(owner=user)
        companies = Company.objects.filter(owner=user)
        deals = Deal.objects.filter(owner=user)
        tasks = Task.objects.filter(owner=user)

        total_deal_value = deals.aggregate(total=Sum('value'))['total'] or 0
        won_deal_value = deals.filter(stage='closed_won').aggregate(total=Sum('value'))['total'] or 0

        deals_by_stage = {}
        for stage_key, stage_label in Deal.STAGE_CHOICES:
            stage_deals = deals.filter(stage=stage_key)
            deals_by_stage[stage_key] = {
                'label': stage_label,
                'count': stage_deals.count(),
                'value': float(stage_deals.aggregate(total=Sum('value'))['total'] or 0),
            }

        tasks_due_soon = tasks.filter(
            due_date__gte=today,
            due_date__lte=week_ahead,
        ).exclude(status='done').order_by('due_date')[:5]

        recent_contacts = contacts.order_by('-created_at')[:5]

        return Response({
            'total_contacts': contacts.count(),
            'total_companies': companies.count(),
            'total_deals': deals.count(),
            'total_deal_value': float(total_deal_value),
            'won_deal_value': float(won_deal_value),
            'deals_by_stage': deals_by_stage,
            'tasks_due_soon': TaskSerializer(tasks_due_soon, many=True).data,
            'recent_contacts': ContactSerializer(recent_contacts, many=True).data,
            'open_tasks': tasks.exclude(status='done').count(),
        })
