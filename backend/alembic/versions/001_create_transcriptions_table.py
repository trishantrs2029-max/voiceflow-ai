"""create transcriptions table

Revision ID: 001_initial
Revises: 
Create Date: 2026-12-09 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "001_initial"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "transcriptions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("language", sa.String(length=50), nullable=False),
        sa.Column("duration", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_transcriptions_id"), "transcriptions", ["id"], unique=False)
    op.create_index(op.f("ix_transcriptions_title"), "transcriptions", ["title"], unique=False)
    op.create_index(op.f("ix_transcriptions_language"), "transcriptions", ["language"], unique=False)
    op.create_index(op.f("ix_transcriptions_created_at"), "transcriptions", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_transcriptions_created_at"), table_name="transcriptions")
    op.drop_index(op.f("ix_transcriptions_language"), table_name="transcriptions")
    op.drop_index(op.f("ix_transcriptions_title"), table_name="transcriptions")
    op.drop_index(op.f("ix_transcriptions_id"), table_name="transcriptions")
    op.drop_table("transcriptions")
