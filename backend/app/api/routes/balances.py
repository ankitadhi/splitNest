from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_group_member
from app.database.session import get_db
from app.schemas.domain import BalanceRead
from app.services import store

router = APIRouter()


@router.get("", response_model=list[BalanceRead])
def list_balances(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BalanceRead]:
    """Only returns balances from groups the user is a member of."""
    return store.list_balances_for_user(db, current_user)


@router.get("/group/{group_id}", response_model=list[BalanceRead])
def list_group_balances(
    group_id: str,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> list[BalanceRead]:
    return store.list_balances(db, group_id)
