"""Seed data: two users with a few tasks each, ready for a demo.

Run with:
    python -m seed.seed_data
    (inside Docker: docker compose exec api python -m seed.seed_data)

Idempotent: it only creates what is missing. A user is created if the email
does not exist; a task is created if that user has no task with the same
title. Nothing is ever deleted, so running it twice is safe.

The tasks are designed for the demo:
- every status and priority appears at least once;
- several open tasks share a department, so the task assistant has related
  tasks in its context;
- one task has no description, so the assistant asks clarifying questions;
- Bruno has a task with a title similar to Ana's, to show they don't leak.
"""

import asyncio
import logging
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_maker, engine
from app.core.logging import setup_logging
from app.core.security import hash_password
from app.models import Task, User
from app.schemas.task import TaskPriority, TaskStatus

logger = logging.getLogger("seed")

SEED_PASSWORD = "password123"


@dataclass(frozen=True)
class SeedTask:
    title: str
    department: str
    priority: TaskPriority
    status: TaskStatus = TaskStatus.PENDING
    description: str | None = None


SEED_DATA: dict[tuple[str, str], list[SeedTask]] = {
    ("ana@example.com", "Ana Souza"): [
        SeedTask(
            "Revisar relatório financeiro do Q3",
            "Financeiro",
            TaskPriority.HIGH,
            description="Conferir receitas e despesas do trimestre antes da "
            "reunião de diretoria de sexta-feira.",
        ),
        SeedTask(
            "Conciliar extratos bancários de outubro",
            "Financeiro",
            TaskPriority.MEDIUM,
            TaskStatus.IN_PROGRESS,
            description="Bater os extratos das 3 contas com os lançamentos do ERP.",
        ),
        SeedTask(
            "Pagar fornecedores da semana",
            "Financeiro",
            TaskPriority.URGENT,
            description="Boletos vencendo até quarta-feira.",
        ),
        SeedTask(
            "Atualizar planilha de orçamento 2027",
            "Financeiro",
            TaskPriority.LOW,
        ),
        SeedTask(
            "Preparar proposta para o cliente Acme",
            "Comercial",
            TaskPriority.HIGH,
            TaskStatus.IN_PROGRESS,
            description="Proposta de renovação anual com desconto de 10%.",
        ),
        SeedTask(
            "Enviar nota fiscal de setembro",
            "Financeiro",
            TaskPriority.MEDIUM,
            TaskStatus.COMPLETED,
            description="NF já emitida, falta enviar por e-mail ao cliente.",
        ),
    ],
    ("bruno@example.com", "Bruno Lima"): [
        SeedTask(
            "Revisar relatório de vendas",
            "Comercial",
            TaskPriority.URGENT,
            description="Números de vendas de outubro por região.",
        ),
        SeedTask(
            "Ligar para leads da feira",
            "Comercial",
            TaskPriority.HIGH,
            TaskStatus.IN_PROGRESS,
            description="Lista com 25 contatos coletados no evento.",
        ),
        SeedTask(
            "Atualizar CRM com novos contatos",
            "Comercial",
            TaskPriority.MEDIUM,
        ),
        SeedTask(
            "Migrar servidor de e-mail",
            "TI",
            TaskPriority.HIGH,
            description="Mover as caixas de e-mail para o novo provedor sem "
            "perder mensagens.",
        ),
        SeedTask(
            "Renovar licenças do antivírus",
            "TI",
            TaskPriority.LOW,
            TaskStatus.COMPLETED,
        ),
    ],
}


async def _get_or_create_user(db: AsyncSession, email: str, full_name: str) -> User:
    user = await db.scalar(select(User).where(User.email == email))
    if user is not None:
        logger.info("seed_user_exists", extra={"email": email})
        return user

    user = User(
        email=email, full_name=full_name, hashed_password=hash_password(SEED_PASSWORD)
    )
    db.add(user)
    await db.flush()
    logger.info("seed_user_created", extra={"email": email})
    return user


async def _create_missing_tasks(
    db: AsyncSession, user: User, tasks: list[SeedTask]
) -> int:
    existing = set(await db.scalars(select(Task.title).where(Task.user_id == user.id)))
    created = 0
    for seed_task in tasks:
        if seed_task.title in existing:
            continue
        db.add(
            Task(
                title=seed_task.title,
                description=seed_task.description,
                status=seed_task.status,
                priority=seed_task.priority,
                department=seed_task.department,
                user_id=user.id,
            )
        )
        created += 1
    return created


async def seed() -> None:
    """Create the seed users and tasks that do not exist yet."""
    async with async_session_maker() as db:
        for (email, full_name), tasks in SEED_DATA.items():
            user = await _get_or_create_user(db, email, full_name)
            created = await _create_missing_tasks(db, user, tasks)
            logger.info("seed_tasks_created", extra={"email": email, "count": created})
        await db.commit()


async def main() -> None:
    setup_logging()
    try:
        await seed()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
