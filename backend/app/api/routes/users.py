from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.schemas.domain import UserRead
from app.services import store

router = APIRouter()


@router.get("", response_model=list[UserRead])
def list_users(current_user: str = Depends(get_current_user), db: Session = Depends(get_db)) -> list[UserRead]:
    """List all users — requires authentication."""
    return store.users_list(db)
