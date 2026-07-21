from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.schemas.domain import InviteActionResponse, InviteRead
from app.services import store

router = APIRouter()


@router.get("", response_model=list[InviteRead])
def list_my_invites(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InviteRead]:
    """Get all pending invites for the current user."""
    return store.get_pending_invites_for_user(db, current_user)


@router.post("/{token}/accept", response_model=InviteActionResponse)
def accept_invite(
    token: str,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InviteActionResponse:
    """Accept an invite by token. Validates token ownership and expiry."""
    return store.accept_invite(db, token, current_user)


@router.post("/{token}/decline", response_model=InviteActionResponse)
def decline_invite(
    token: str,
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InviteActionResponse:
    """Decline an invite by token."""
    return store.decline_invite(db, token, current_user)
