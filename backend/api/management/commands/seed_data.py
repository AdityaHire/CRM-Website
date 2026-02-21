import random
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Company, Contact, Deal, Task, Note
from datetime import date, timedelta


COMPANIES = [
    ("Acme Corp", "Technology", "https://acme.com", "info@acme.com", "+1 415 000 0001"),
    ("Globex Industries", "Manufacturing", "https://globex.com", "contact@globex.com", "+1 212 000 0002"),
    ("Initech Solutions", "Software", "https://initech.io", "hello@initech.io", "+1 650 000 0003"),
    ("Umbrella Ltd", "Pharmaceuticals", "https://umbrella.com", "bd@umbrella.com", "+1 312 000 0004"),
    ("Hooli Inc", "Technology", "https://hooli.com", "sales@hooli.com", "+1 408 000 0005"),
    ("Pied Piper", "Software", "https://piedpiper.com", "team@piedpiper.com", "+1 650 000 0006"),
    ("Dunder Mifflin", "Paper & Office Supplies", "https://dundermifflin.com", "info@dundermifflin.com", "+1 570 000 0007"),
    ("Stark Industries", "Aerospace & Defense", "https://stark.com", "ir@stark.com", "+1 917 000 0008"),
]

FIRST_NAMES = ["Alice", "Bob", "Carol", "David", "Emma", "Frank", "Grace", "Henry",
               "Isabella", "James", "Karen", "Liam", "Mia", "Noah", "Olivia", "Peter",
               "Quinn", "Rachel", "Samuel", "Tina"]

LAST_NAMES = ["Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
              "Martinez", "Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris",
              "Martin", "Thompson", "Moore", "Robinson", "Lee", "Walker"]

JOB_TITLES = ["CEO", "CTO", "CFO", "VP of Sales", "Head of Marketing", "Product Manager",
               "Account Executive", "Software Engineer", "Data Analyst", "Operations Manager",
               "Business Developer", "Sales Director", "Procurement Manager", "IT Manager"]

DEAL_TITLES = [
    "Annual Enterprise License", "Cloud Migration Project", "Consulting Retainer",
    "Custom Integration Package", "Premium Support Agreement", "Data Platform Upgrade",
    "Mobile App Development", "Security Audit Contract", "SaaS Subscription Renewal",
    "API Partner Deal", "E-commerce Revamp", "ERP Implementation", "Digital Transformation",
    "Managed Services Contract", "Hardware Refresh Program",
]

TASK_TITLES = [
    "Follow up after demo call", "Send proposal document", "Schedule onboarding meeting",
    "Review contract terms", "Prepare pricing deck", "Check in after trial period",
    "Confirm decision timeline", "Send case study", "Book product walkthrough",
    "Introduce to success team", "Validate technical requirements", "Collect procurement docs",
    "Get legal sign-off", "Update CRM with call notes", "Send invoice",
]

NOTE_CONTENTS = [
    "Had a great discovery call. Client is interested in the enterprise plan and wants a follow-up demo next week.",
    "Decision maker is on holiday until March. Resume outreach after the 10th.",
    "They're evaluating 3 other vendors. Price is a key factor — prepare a competitive offer.",
    "Technical team loved the API docs. Main concern is GDPR compliance — send the DPA.",
    "Champion is very enthusiastic. She needs budget approval from the CFO before proceeding.",
    "Deal stalled — key contact left the company. Need to identify new champion.",
    "Client requested a 30-day pilot before signing. Set up a sandbox environment.",
    "Mentioned pain point: their current system doesn't integrate with Salesforce. Big opportunity.",
    "Agreed to revisit Q2. Put a reminder for April 1st.",
    "Pricing objection raised. Offered a 15% discount for annual upfront payment.",
    "Referred by existing customer John Smith at Globex. Warm lead.",
    "Wants white-label option — escalate to product team for feasibility check.",
]


class Command(BaseCommand):
    help = "Populate the database with realistic dummy CRM data"

    def handle(self, *args, **kwargs):
        # ── Create demo user ─────────────────────────────────────────────────
        user, created = User.objects.get_or_create(
            username="demo",
            defaults={
                "email": "demo@crm.io",
                "first_name": "Demo",
                "last_name": "User",
            },
        )
        if created:
            user.set_password("demo1234")
            user.save()
            self.stdout.write(self.style.SUCCESS("Created demo user: demo / demo1234"))
        else:
            self.stdout.write("Demo user already exists — reusing it.")

        # ── Companies ────────────────────────────────────────────────────────
        companies = []
        for name, industry, website, email, phone in COMPANIES:
            c, _ = Company.objects.get_or_create(
                owner=user, name=name,
                defaults=dict(industry=industry, website=website,
                              email=email, phone=phone)
            )
            companies.append(c)
        self.stdout.write(f"  {len(companies)} companies ready")

        # ── Contacts ─────────────────────────────────────────────────────────
        statuses = [s[0] for s in Contact.LEAD_STATUS]
        contacts = []
        used_names = set()
        for _ in range(25):
            for __ in range(20):
                fn = random.choice(FIRST_NAMES)
                ln = random.choice(LAST_NAMES)
                if (fn, ln) not in used_names:
                    used_names.add((fn, ln))
                    break
            c, _ = Contact.objects.get_or_create(
                owner=user, first_name=fn, last_name=ln,
                defaults=dict(
                    email=f"{fn.lower()}.{ln.lower()}@example.com",
                    phone=f"+1 {random.randint(200,999)} {random.randint(100,999)} {random.randint(1000,9999)}",
                    job_title=random.choice(JOB_TITLES),
                    status=random.choice(statuses),
                    company=random.choice(companies + [None, None]),
                )
            )
            contacts.append(c)
        self.stdout.write(f"  {len(contacts)} contacts ready")

        # ── Deals ────────────────────────────────────────────────────────────
        stages = [s[0] for s in Deal.STAGE_CHOICES]
        deals = []
        used_titles = set()
        for _ in range(20):
            title = random.choice(DEAL_TITLES)
            if title in used_titles:
                title = f"{title} #{random.randint(2, 9)}"
            used_titles.add(title)
            close_offset = random.randint(-30, 120)
            d, _ = Deal.objects.get_or_create(
                owner=user, title=title,
                defaults=dict(
                    value=round(random.uniform(2500, 150000), -2),
                    stage=random.choice(stages),
                    contact=random.choice(contacts + [None]),
                    company=random.choice(companies + [None]),
                    expected_close_date=date.today() + timedelta(days=close_offset),
                )
            )
            deals.append(d)
        self.stdout.write(f"  {len(deals)} deals ready")

        # ── Tasks ────────────────────────────────────────────────────────────
        priorities = [p[0] for p in Task.PRIORITY_CHOICES]
        task_statuses = [s[0] for s in Task.STATUS_CHOICES]
        task_titles_used = set()
        tasks_created = 0
        for _ in range(18):
            title = random.choice(TASK_TITLES)
            if title in task_titles_used:
                title = f"{title} ({random.choice(contacts).first_name})"
            task_titles_used.add(title)
            due_offset = random.randint(-5, 21)
            t, created_ = Task.objects.get_or_create(
                owner=user, title=title,
                defaults=dict(
                    priority=random.choice(priorities),
                    status=random.choice(task_statuses),
                    due_date=date.today() + timedelta(days=due_offset),
                    contact=random.choice(contacts + [None, None]),
                    deal=random.choice(deals + [None, None]),
                )
            )
            if created_:
                tasks_created += 1
        self.stdout.write(f"  {tasks_created} tasks created")

        # ── Notes ────────────────────────────────────────────────────────────
        notes_created = 0
        for i, content in enumerate(NOTE_CONTENTS):
            n, created_ = Note.objects.get_or_create(
                owner=user, content=content,
                defaults=dict(
                    contact=random.choice(contacts + [None]),
                    deal=random.choice(deals + [None]),
                    company=random.choice(companies + [None]),
                )
            )
            if created_:
                notes_created += 1
        self.stdout.write(f"  {notes_created} notes created")

        self.stdout.write(self.style.SUCCESS(
            "\n✓ Dummy data loaded! Login with:  demo / demo1234"
        ))
