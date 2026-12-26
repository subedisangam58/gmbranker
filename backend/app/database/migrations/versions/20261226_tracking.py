"""Store scan history and account preferences. Archive duplicate terms without deleting observations."""
from alembic import op
import sqlalchemy as sa

revision = "20261226tracking"
down_revision = "76bd4a55c6d1"


def upgrade():
    op.add_column("keywords", sa.Column("monthly_volume", sa.Integer()))
    op.add_column("users", sa.Column("verified", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("verification_sent", sa.DateTime()))
    op.add_column("businesses", sa.Column("grid", sa.JSON()))
    op.add_column("users", sa.Column("preferences", sa.JSON()))
    op.add_column("users", sa.Column("session_version", sa.Integer(), nullable=False, server_default="0"))
    op.drop_index("ix_businesses_place_id", table_name="businesses")
    op.create_unique_constraint("uq_owner_place", "businesses", ["user_id", "place_id"])
    op.add_column("keywords", sa.Column("archived", sa.Boolean(), nullable=False, server_default=sa.false()))
    # Prefer the most recently observed history, breaking ties by original ID.
    op.execute("""
        WITH latest AS (
            SELECT keyword_id, max(rank_date) AS last_seen FROM rankings GROUP BY keyword_id
        ), copies AS (
            SELECT k.id, row_number() OVER (
                PARTITION BY k.business_id, lower(trim(k.text))
                ORDER BY latest.last_seen DESC NULLS LAST, k.id
            ) AS position
            FROM keywords k LEFT JOIN latest ON latest.keyword_id = k.id
        )
        UPDATE keywords SET archived = true FROM copies
        WHERE keywords.id = copies.id AND copies.position > 1
    """)
    op.execute("CREATE UNIQUE INDEX uq_keyword_normalized ON keywords (business_id, lower(trim(text))) WHERE NOT archived")
    op.create_table("comparisons",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("business_id", sa.Integer(), sa.ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("keyword", sa.String(255), nullable=False),
        sa.Column("radius", sa.Integer(), nullable=False),
        sa.Column("results", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_comparisons_business_id", "comparisons", ["business_id"])
    op.create_table("scans",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("business_id", sa.Integer(), sa.ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("total", sa.Integer(), nullable=False),
        sa.Column("completed", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("finished_at", sa.DateTime()))
    op.create_index("ix_scans_business_id", "scans", ["business_id"])
    op.create_index("one_active_scan", "scans", ["business_id"], unique=True,
                    postgresql_where=sa.text("status in ('queued','running')"))
    op.drop_constraint("uq_ranking_business_keyword_lat_lng_date", "rankings")
    op.add_column("rankings", sa.Column("scan_id", sa.Integer(), sa.ForeignKey("scans.id", ondelete="CASCADE")))
    op.alter_column("rankings", "rank", nullable=True)
    op.create_unique_constraint("uq_scan_point", "rankings", ["scan_id","keyword_id","lat","lng"])
    op.create_index("ix_rankings_scan_id", "rankings", ["scan_id"])
    op.create_index("ix_rank_history", "rankings", ["business_id", "rank_date", "keyword_id"])


def downgrade():
    # PostgreSQL rejects rollback when newer observations violate legacy constraints.
    op.alter_column("rankings", "rank", nullable=False)
    op.create_unique_constraint("uq_ranking_business_keyword_lat_lng_date", "rankings",
                                ["business_id","keyword_id","lat","lng","rank_date"])
    op.drop_index("ix_rank_history")
    op.drop_column("rankings", "scan_id")
    op.drop_table("scans")
    op.drop_table("comparisons")
    op.drop_index("uq_keyword_normalized")
    op.drop_column("keywords", "archived")
    op.drop_constraint("uq_owner_place", "businesses")
    op.create_index("ix_businesses_place_id", "businesses", ["place_id"], unique=True)
    op.drop_column("keywords","monthly_volume")
    op.drop_column("businesses", "grid")
    op.drop_column("users", "verified")
    op.drop_column("users", "verification_sent")
    op.drop_column("users", "preferences")
    op.drop_column("users", "session_version")
