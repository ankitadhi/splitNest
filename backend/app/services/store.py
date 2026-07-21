"""
Database-backed store — replaces the old MemoryStore.
All functions accept a SQLAlchemy Session and operate on the MySQL database.
"""
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.entities import (
    Balance,
    Expense,
    ExpenseParticipant,
    Group,
    GroupInvite,
    GroupMember,
    Settlement,
    User,
)
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.domain import (
    ActivityRead,
    BalanceRead,
    ExpenseCreate,
    ExpenseRead,
    GroupCreate,
    GroupRead,
    InviteActionResponse,
    InviteRead,
    SettlementCreate,
    SettlementRead,
    UserRead,
)

INVITE_EXPIRY_DAYS = 7


# --- Auth ---


def register(db: Session, request: RegisterRequest) -> TokenResponse:
    existing = db.query(User).filter(User.email == request.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user_id = str(uuid4())
    user = User(
        id=user_id,
        username=request.username,
        email=request.email,
        password_hash=hash_password(request.password),
    )
    db.add(user)
    db.flush()

    # Resolve pending invites for this email
    _resolve_pending_invites(db, request.email, user_id)
    db.commit()
    return TokenResponse(access_token=create_access_token(user_id))


def login(db: Session, request: LoginRequest) -> TokenResponse:
    user = db.query(User).filter(User.email == request.email).first()
    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return TokenResponse(access_token=create_access_token(user.id))


def get_user(db: Session, user_id: str) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


def user_exists(db: Session, user_id: str) -> bool:
    return db.query(User).filter(User.id == user_id).first() is not None


# --- Users ---


def users_list(db: Session) -> list[UserRead]:
    users = db.query(User).all()
    return [UserRead(id=u.id, username=u.username, email=u.email, avatar=u.avatar) for u in users]


# --- Membership helpers ---


def is_active_member(db: Session, group_id: str, user_id: str) -> bool:
    return (
        db.query(GroupMember)
        .filter(
            GroupMember.group_id == group_id,
            GroupMember.user_id == user_id,
            GroupMember.status == "active",
        )
        .first()
        is not None
    )


def _add_member(db: Session, group_id: str, user_id: str, role: str = "member", member_status: str = "active") -> None:
    member = GroupMember(
        id=str(uuid4()),
        group_id=group_id,
        user_id=user_id,
        role=role,
        status=member_status,
    )
    db.add(member)


def _get_active_member_ids(db: Session, group_id: str) -> list[str]:
    members = (
        db.query(GroupMember.user_id)
        .filter(GroupMember.group_id == group_id, GroupMember.status == "active")
        .all()
    )
    return [m[0] for m in members]


def _get_member_names(db: Session, group_id: str) -> dict[str, str]:
    """Return a dict mapping user_id -> username for all active members of a group."""
    members = (
        db.query(GroupMember.user_id, User.username)
        .join(User, User.id == GroupMember.user_id)
        .filter(GroupMember.group_id == group_id, GroupMember.status == "active")
        .all()
    )
    return {uid: uname for uid, uname in members}


# --- Groups ---


def create_group(db: Session, request: GroupCreate, current_user_id: str) -> GroupRead:
    group_id = str(uuid4())
    now = datetime.now(timezone.utc)
    group = Group(
        id=group_id,
        name=request.name,
        description=request.description,
        created_by=current_user_id,
        created_at=now,
    )
    db.add(group)
    db.flush()

    # Creator is automatically an active admin member
    _add_member(db, group_id, current_user_id, role="admin", member_status="active")
    db.commit()

    return GroupRead(
        id=group_id,
        name=request.name,
        description=request.description,
        created_by=current_user_id,
        member_ids=_get_active_member_ids(db, group_id),
        member_names=_get_member_names(db, group_id),
        created_at=now,
    )


def list_groups_for_user(db: Session, user_id: str) -> list[GroupRead]:
    member_rows = (
        db.query(GroupMember.group_id)
        .filter(GroupMember.user_id == user_id, GroupMember.status == "active")
        .all()
    )
    group_ids = [r[0] for r in member_rows]
    if not group_ids:
        return []

    groups = db.query(Group).filter(Group.id.in_(group_ids)).all()
    return [
        GroupRead(
            id=g.id,
            name=g.name,
            description=g.description,
            created_by=g.created_by,
            member_ids=_get_active_member_ids(db, g.id),
            member_names=_get_member_names(db, g.id),
            created_at=g.created_at,
        )
        for g in groups
    ]


def get_group(db: Session, group_id: str) -> GroupRead:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return GroupRead(
        id=group.id,
        name=group.name,
        description=group.description,
        created_by=group.created_by,
        member_ids=_get_active_member_ids(db, group.id),
        member_names=_get_member_names(db, group.id),
        created_at=group.created_at,
    )


# --- Invites ---


def create_invites(db: Session, group_id: str, emails: list[str], inviter_id: str) -> list[InviteRead]:
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")

    inviter = get_user(db, inviter_id)
    results: list[InviteRead] = []

    for email in emails:
        # Skip if already an active member
        target_user = db.query(User).filter(User.email == email).first()
        if target_user and is_active_member(db, group_id, target_user.id):
            continue

        # Skip if pending invite exists
        existing = (
            db.query(GroupInvite)
            .filter(
                GroupInvite.group_id == group_id,
                GroupInvite.invited_email == email,
                GroupInvite.status == "pending",
            )
            .first()
        )
        if existing:
            continue

        invite_id = str(uuid4())
        token = str(uuid4())
        now = datetime.now(timezone.utc)
        expires = now + timedelta(days=INVITE_EXPIRY_DAYS)

        invite = GroupInvite(
            id=invite_id,
            group_id=group_id,
            invited_email=email,
            invited_user_id=target_user.id if target_user else None,
            invited_by_user_id=inviter_id,
            status="pending",
            token=token,
            created_at=now,
            expires_at=expires,
        )
        db.add(invite)

        results.append(
            InviteRead(
                id=invite_id,
                group_id=group_id,
                group_name=group.name,
                invited_email=email,
                invited_by=inviter.username,
                status="pending",
                token=token,
                created_at=now,
                expires_at=expires,
            )
        )

    db.commit()
    return results


def get_pending_invites_for_user(db: Session, user_id: str) -> list[InviteRead]:
    user = get_user(db, user_id)
    now = datetime.now(timezone.utc)

    invites = (
        db.query(GroupInvite)
        .filter(
            GroupInvite.status == "pending",
            (GroupInvite.invited_email == user.email) | (GroupInvite.invited_user_id == user_id),
        )
        .all()
    )

    results: list[InviteRead] = []
    for inv in invites:
        if inv.expires_at < now:
            inv.status = "expired"
            continue

        group = db.query(Group).filter(Group.id == inv.group_id).first()
        inviter = db.query(User).filter(User.id == inv.invited_by_user_id).first()
        results.append(
            InviteRead(
                id=inv.id,
                group_id=inv.group_id,
                group_name=group.name if group else "Unknown",
                invited_email=inv.invited_email,
                invited_by=inviter.username if inviter else "Unknown",
                status="pending",
                token=inv.token,
                created_at=inv.created_at,
                expires_at=inv.expires_at,
            )
        )

    db.commit()  # persist any expired status changes
    return results


def accept_invite(db: Session, token: str, user_id: str) -> InviteActionResponse:
    invite = db.query(GroupInvite).filter(GroupInvite.token == token).first()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")

    if invite.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invite already {invite.status}")

    if invite.expires_at < datetime.now(timezone.utc):
        invite.status = "expired"
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite has expired")

    user = get_user(db, user_id)
    if invite.invited_email != user.email and invite.invited_user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This invite is not for you")

    invite.status = "accepted"
    invite.invited_user_id = user_id

    if not is_active_member(db, invite.group_id, user_id):
        _add_member(db, invite.group_id, user_id, role="member", member_status="active")

    db.commit()

    group = db.query(Group).filter(Group.id == invite.group_id).first()
    return InviteActionResponse(
        status="accepted",
        group_id=invite.group_id,
        message=f"You have joined {group.name if group else 'the group'}",
    )


def decline_invite(db: Session, token: str, user_id: str) -> InviteActionResponse:
    invite = db.query(GroupInvite).filter(GroupInvite.token == token).first()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")

    if invite.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invite already {invite.status}")

    user = get_user(db, user_id)
    if invite.invited_email != user.email and invite.invited_user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This invite is not for you")

    invite.status = "declined"
    db.commit()
    return InviteActionResponse(
        status="declined",
        group_id=invite.group_id,
        message="Invite declined",
    )


def _resolve_pending_invites(db: Session, email: str, user_id: str) -> None:
    pending = db.query(GroupInvite).filter(GroupInvite.invited_email == email, GroupInvite.status == "pending").all()
    for inv in pending:
        inv.invited_user_id = user_id


# --- Expenses ---


def create_expense(db: Session, request: ExpenseCreate, current_user_id: str) -> ExpenseRead:
    group = db.query(Group).filter(Group.id == request.group_id).first()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")

    active_members = _get_active_member_ids(db, request.group_id)
    participant_ids = request.participant_ids or active_members

    for pid in participant_ids:
        if pid not in active_members:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"User {pid} is not an active member")

    expense_id = str(uuid4())
    now = datetime.now(timezone.utc)
    expense = Expense(
        id=expense_id,
        group_id=request.group_id,
        paid_by=request.paid_by,
        title=request.title,
        description=request.description,
        amount=request.amount,
        category=request.category.value,
        date=now,
        created_at=now,
    )
    db.add(expense)
    db.flush()

    # Calculate shares and add participants
    shares = _calculate_shares(request, participant_ids)
    for pid in participant_ids:
        ep = ExpenseParticipant(
            id=str(uuid4()),
            expense_id=expense_id,
            user_id=pid,
            share_amount=shares.get(pid, 0),
        )
        db.add(ep)

    db.commit()

    return ExpenseRead(
        id=expense_id,
        group_id=request.group_id,
        paid_by=request.paid_by,
        title=request.title,
        description=request.description,
        amount=request.amount,
        category=request.category,
        participant_ids=participant_ids,
        split_type=request.split_type,
        split_values=request.split_values,
        recurring=request.recurring,
        date=now,
    )


def update_expense(db: Session, expense_id: str, request: ExpenseCreate, current_user_id: str) -> ExpenseRead:
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")

    group = db.query(Group).filter(Group.id == request.group_id).first()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")

    active_members = _get_active_member_ids(db, request.group_id)
    participant_ids = request.participant_ids or active_members

    # Update expense fields
    expense.group_id = request.group_id
    expense.paid_by = request.paid_by
    expense.title = request.title
    expense.description = request.description
    expense.amount = request.amount
    expense.category = request.category.value

    # Remove old participants and add new ones
    db.query(ExpenseParticipant).filter(ExpenseParticipant.expense_id == expense_id).delete()
    shares = _calculate_shares(request, participant_ids)
    for pid in participant_ids:
        ep = ExpenseParticipant(
            id=str(uuid4()),
            expense_id=expense_id,
            user_id=pid,
            share_amount=shares.get(pid, 0),
        )
        db.add(ep)

    db.commit()

    return ExpenseRead(
        id=expense_id,
        group_id=request.group_id,
        paid_by=request.paid_by,
        title=request.title,
        description=request.description,
        amount=request.amount,
        category=request.category,
        participant_ids=participant_ids,
        split_type=request.split_type,
        split_values=request.split_values,
        recurring=request.recurring,
        date=expense.date,
    )


def delete_expense(db: Session, expense_id: str, current_user_id: str) -> dict[str, str]:
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")

    db.query(ExpenseParticipant).filter(ExpenseParticipant.expense_id == expense_id).delete()
    db.delete(expense)
    db.commit()
    return {"status": "deleted", "id": expense_id}


def list_expenses(db: Session, group_id: str | None = None) -> list[ExpenseRead]:
    query = db.query(Expense)
    if group_id:
        query = query.filter(Expense.group_id == group_id)
    expenses = query.all()
    return [_expense_to_read(db, e) for e in expenses]


def list_expenses_for_user(db: Session, user_id: str) -> list[ExpenseRead]:
    group_ids = [
        r[0]
        for r in db.query(GroupMember.group_id)
        .filter(GroupMember.user_id == user_id, GroupMember.status == "active")
        .all()
    ]
    if not group_ids:
        return []
    expenses = db.query(Expense).filter(Expense.group_id.in_(group_ids)).all()
    return [_expense_to_read(db, e) for e in expenses]


def get_expense(db: Session, expense_id: str) -> Expense | None:
    return db.query(Expense).filter(Expense.id == expense_id).first()


# --- Balances ---


def list_balances(db: Session, group_id: str | None = None) -> list[BalanceRead]:
    """Compute balances from expenses and participants."""
    query = db.query(Expense)
    if group_id:
        query = query.filter(Expense.group_id == group_id)
    expenses = query.all()

    balances: dict[tuple[str, str, str], float] = {}

    for expense in expenses:
        participants = (
            db.query(ExpenseParticipant).filter(ExpenseParticipant.expense_id == expense.id).all()
        )
        for p in participants:
            if p.user_id == expense.paid_by:
                continue
            if p.share_amount <= 0:
                continue
            key = (expense.group_id, p.user_id, expense.paid_by)
            balances[key] = balances.get(key, 0) + p.share_amount

    # Get settled pairs
    settled_query = db.query(Settlement)
    if group_id:
        settled_query = settled_query.filter(Settlement.group_id == group_id)
    settled_keys = {(s.group_id, s.payer, s.receiver) for s in settled_query.all()}

    return [
        BalanceRead(
            id=f"{grp}:{payer}:{receiver}",
            group_id=grp,
            from_user=payer,
            to_user=receiver,
            amount=round(amount, 2),
            is_settled=(grp, payer, receiver) in settled_keys,
        )
        for (grp, payer, receiver), amount in balances.items()
        if amount > 0
    ]


def list_balances_for_user(db: Session, user_id: str) -> list[BalanceRead]:
    group_ids = [
        r[0]
        for r in db.query(GroupMember.group_id)
        .filter(GroupMember.user_id == user_id, GroupMember.status == "active")
        .all()
    ]
    if not group_ids:
        return []

    all_balances: list[BalanceRead] = []
    for gid in group_ids:
        all_balances.extend(list_balances(db, gid))
    return all_balances


# --- Settlements ---


def create_settlement(db: Session, request: SettlementCreate, current_user_id: str) -> SettlementRead:
    settlement_id = str(uuid4())
    now = datetime.now(timezone.utc)
    settlement = Settlement(
        id=settlement_id,
        group_id=request.group_id,
        payer=request.payer,
        receiver=request.receiver,
        amount=request.amount,
        date=now,
    )
    db.add(settlement)
    db.commit()
    return SettlementRead(
        id=settlement_id,
        group_id=request.group_id,
        payer=request.payer,
        receiver=request.receiver,
        amount=request.amount,
        date=now,
    )


def list_settlements(db: Session, group_id: str | None = None) -> list[SettlementRead]:
    query = db.query(Settlement)
    if group_id:
        query = query.filter(Settlement.group_id == group_id)
    settlements = query.all()
    return [
        SettlementRead(
            id=s.id,
            group_id=s.group_id,
            payer=s.payer,
            receiver=s.receiver,
            amount=s.amount,
            date=s.date,
        )
        for s in settlements
    ]


def list_settlements_for_user(db: Session, user_id: str) -> list[SettlementRead]:
    group_ids = [
        r[0]
        for r in db.query(GroupMember.group_id)
        .filter(GroupMember.user_id == user_id, GroupMember.status == "active")
        .all()
    ]
    if not group_ids:
        return []
    return list_settlements(db, None)


# --- Activity (simple — no separate table, derive from data) ---
# For now, activity is not persisted separately. You can add an Activity table later.


def list_activities(db: Session, group_id: str | None = None) -> list[ActivityRead]:
    # Return empty for now — can be enhanced with an Activity table
    return []


def list_activities_for_user(db: Session, user_id: str) -> list[ActivityRead]:
    return []


# --- Helpers ---


def _calculate_shares(request: ExpenseCreate, participant_ids: list[str]) -> dict[str, float]:
    """Calculate each participant's share based on split type."""
    amount = request.amount
    split_type = request.split_type.value
    split_values = request.split_values

    shares: dict[str, float] = {}

    if split_type == "exact":
        for pid in participant_ids:
            shares[pid] = split_values.get(pid, 0)
    elif split_type == "percentage":
        for pid in participant_ids:
            shares[pid] = round(amount * split_values.get(pid, 0) / 100, 2)
    elif split_type == "shares":
        total_shares = sum(split_values.get(pid, 1) for pid in participant_ids)
        for pid in participant_ids:
            shares[pid] = round(amount * split_values.get(pid, 1) / total_shares, 2) if total_shares else 0
    else:  # equal
        per_person = round(amount / len(participant_ids), 2)
        for pid in participant_ids:
            shares[pid] = per_person

    return shares


def _expense_to_read(db: Session, expense: Expense) -> ExpenseRead:
    """Convert an Expense ORM object to ExpenseRead schema."""
    participants = (
        db.query(ExpenseParticipant).filter(ExpenseParticipant.expense_id == expense.id).all()
    )
    participant_ids = [p.user_id for p in participants]

    return ExpenseRead(
        id=expense.id,
        group_id=expense.group_id,
        paid_by=expense.paid_by,
        title=expense.title,
        description=expense.description,
        amount=expense.amount,
        category=expense.category,
        participant_ids=participant_ids,
        split_type="equal",  # stored in participants; default display
        split_values={},
        recurring="none",
        date=expense.date,
    )
