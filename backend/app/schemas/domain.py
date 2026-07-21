from datetime import datetime
from enum import Enum

from pydantic import BaseModel, EmailStr, Field


class ExpenseCategory(str, Enum):
    food = "Food"
    travel = "Travel"
    shopping = "Shopping"
    bills = "Bills"
    entertainment = "Entertainment"
    others = "Others"


class SplitType(str, Enum):
    equal = "equal"
    exact = "exact"
    percentage = "percentage"
    shares = "shares"


class RecurringFrequency(str, Enum):
    none = "none"
    weekly = "weekly"
    monthly = "monthly"


class MemberStatus(str, Enum):
    active = "active"
    pending = "pending"
    removed = "removed"


class InviteStatus(str, Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"
    expired = "expired"


# --- User ---

class UserRead(BaseModel):
    id: str
    username: str
    email: str
    avatar: str | None = None


# --- Group ---

class GroupCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = ""
    member_ids: list[str] = Field(default_factory=list)


class GroupRead(BaseModel):
    id: str
    name: str
    description: str
    created_by: str
    member_ids: list[str]
    member_names: dict[str, str] = Field(default_factory=dict)  # user_id -> username
    created_at: datetime


# --- Group Invite ---

class InviteCreate(BaseModel):
    """Invite one or more users by email."""
    emails: list[EmailStr] = Field(min_length=1, max_length=20)


class InviteRead(BaseModel):
    id: str
    group_id: str
    group_name: str
    invited_email: str
    invited_by: str
    status: InviteStatus
    token: str
    created_at: datetime
    expires_at: datetime


class InviteActionResponse(BaseModel):
    status: str
    group_id: str
    message: str


# --- Expense ---

class ExpenseCreate(BaseModel):
    group_id: str
    paid_by: str
    title: str = Field(min_length=2, max_length=160)
    description: str = ""
    amount: float = Field(gt=0)
    category: ExpenseCategory = ExpenseCategory.others
    participant_ids: list[str] = Field(default_factory=list)
    split_type: SplitType = SplitType.equal
    split_values: dict[str, float] = Field(default_factory=dict)
    recurring: RecurringFrequency = RecurringFrequency.none


class ExpenseUpdate(ExpenseCreate):
    pass


class ExpenseRead(BaseModel):
    id: str
    group_id: str
    paid_by: str
    title: str
    description: str
    amount: float
    category: ExpenseCategory
    participant_ids: list[str]
    split_type: SplitType
    split_values: dict[str, float]
    recurring: RecurringFrequency
    date: datetime


# --- Balance ---

class BalanceRead(BaseModel):
    id: str
    group_id: str
    from_user: str
    to_user: str
    amount: float
    is_settled: bool


# --- Settlement ---

class SettlementCreate(BaseModel):
    group_id: str
    payer: str
    receiver: str
    amount: float = Field(gt=0)


class SettlementRead(BaseModel):
    id: str
    group_id: str
    payer: str
    receiver: str
    amount: float
    date: datetime


# --- Activity ---

class ActivityRead(BaseModel):
    id: str
    message: str
    date: datetime
