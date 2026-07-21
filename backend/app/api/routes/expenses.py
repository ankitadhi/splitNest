from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_group_member
from app.database.session import get_db
from app.schemas.domain import ExpenseCreate, ExpenseRead, ExpenseUpdate
from app.services import store

router = APIRouter()


@router.post("", response_model=ExpenseRead)
def create_expense(
    request: ExpenseCreate,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseRead:
    """Create expense — membership is checked internally."""
    if not store.is_active_member(db, request.group_id, current_user):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return store.create_expense(db, request, current_user)


@router.get("", response_model=list[ExpenseRead])
def list_expenses(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ExpenseRead]:
    """Only returns expenses from groups the user is a member of."""
    return store.list_expenses_for_user(db, current_user)


@router.get("/group/{group_id}", response_model=list[ExpenseRead])
def list_group_expenses(
    group_id: str,
    current_user: str = Depends(get_current_user),
    _member: str = Depends(require_group_member),
    db: Session = Depends(get_db),
) -> list[ExpenseRead]:
    return store.list_expenses(db, group_id)


@router.put("/{expense_id}", response_model=ExpenseRead)
def update_expense(
    expense_id: str,
    request: ExpenseUpdate,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseRead:
    if not store.is_active_member(db, request.group_id, current_user):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return store.update_expense(db, expense_id, request, current_user)


@router.delete("/{expense_id}")
def delete_expense(
    expense_id: str,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    expense = store.get_expense(db, expense_id)
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    if not store.is_active_member(db, expense.group_id, current_user):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    return store.delete_expense(db, expense_id, current_user)
