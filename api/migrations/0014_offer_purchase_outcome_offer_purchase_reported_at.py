

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0013_question_area_question_category'),
    ]

    operations = [
        migrations.AddField(
            model_name='offer',
            name='purchase_outcome',
            field=models.CharField(blank=True, choices=[('Bought', 'Bought'), ('Did not buy', 'Did not buy')], default='', max_length=16),
        ),
        migrations.AddField(
            model_name='offer',
            name='purchase_reported_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
