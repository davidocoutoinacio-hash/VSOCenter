from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import HelpCenterArticle, HelpCenterCategory, HelpCenterSection
from app.schemas.schemas import (
    HelpCenterArticleListItem,
    HelpCenterArticleOut,
    HelpCenterCategoryOut,
    HelpCenterSectionOut,
)

router = APIRouter()


@router.get("/help-center/categories", response_model=list[HelpCenterCategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return db.query(HelpCenterCategory).order_by(HelpCenterCategory.position).all()


@router.get("/help-center/sections", response_model=list[HelpCenterSectionOut])
def list_sections(db: Session = Depends(get_db), category_id: int | None = None):
    q = db.query(HelpCenterSection)
    if category_id is not None:
        q = q.filter(HelpCenterSection.category_id == category_id)
    return q.order_by(HelpCenterSection.position).all()


@router.get("/help-center/articles", response_model=list[HelpCenterArticleListItem])
def list_articles(
    db: Session = Depends(get_db),
    section_id: int | None = None,
    search: str | None = None,
    limit: int = 100,
):
    q = db.query(HelpCenterArticle).filter(HelpCenterArticle.draft.is_(False))
    if section_id is not None:
        q = q.filter(HelpCenterArticle.section_id == section_id)
    if search:
        q = q.filter(HelpCenterArticle.title.ilike(f"%{search}%"))
    return q.order_by(HelpCenterArticle.position).limit(limit).all()


@router.get("/help-center/articles/{article_id}", response_model=HelpCenterArticleOut)
def get_article(article_id: int, db: Session = Depends(get_db)):
    article = db.query(HelpCenterArticle).filter_by(id=article_id).one_or_none()
    if article is None:
        raise HTTPException(404, "article not found")
    return article
