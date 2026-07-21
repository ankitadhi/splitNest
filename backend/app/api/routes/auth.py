from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.domain import UserRead
from app.services import store

router = APIRouter()


@router.post("/register", response_model=TokenResponse)
def register(request: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return store.register(db, request)


@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return store.login(db, request)


@router.get("/me", response_model=UserRead)
def me(current_user: str = Depends(get_current_user), db: Session = Depends(get_db)) -> UserRead:
    user = store.get_user(db, current_user)
    return UserRead(id=user.id, username=user.username, email=user.email, avatar=user.avatar)
