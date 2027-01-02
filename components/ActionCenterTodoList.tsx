'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, ListTodo, Plus, Trash2 } from 'lucide-react';
import type { TodoItem } from '@/lib/types';

interface ActionCenterTodoListProps {
  propertyId: string;
}

type TodoFilter = 'all' | 'pending' | 'done';

export default function ActionCenterTodoList({ propertyId }: ActionCenterTodoListProps) {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<TodoFilter>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/todos?propertyId=${encodeURIComponent(propertyId)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setTodos(data);
        }
      })
      .catch((err) => console.error('Failed to load todos:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  const pendingCount = useMemo(() => todos.filter((t) => !t.completed).length, [todos]);
  const doneCount = useMemo(() => todos.filter((t) => t.completed).length, [todos]);

  const visibleTodos = useMemo(() => {
    if (filter === 'pending') return todos.filter((t) => !t.completed);
    if (filter === 'done') return todos.filter((t) => t.completed);
    return todos;
  }, [todos, filter]);

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, title }),
      });
      if (res.ok) {
        const created: TodoItem = await res.json();
        setTodos((prev) => [created, ...prev]);
        setNewTitle('');
      }
    } catch (err) {
      console.error('Failed to add todo:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTodo = async (todo: TodoItem) => {
    const nextCompleted = !todo.completed;
    setTodos((prev) =>
      prev.map((t) =>
        t.id === todo.id
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            }
          : t
      )
    );

    try {
      const res = await fetch(`/api/todos/${encodeURIComponent(todo.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: nextCompleted }),
      });
      if (!res.ok) {
        setTodos((prev) => prev.map((t) => (t.id === todo.id ? todo : t)));
      }
    } catch (err) {
      console.error('Failed to toggle todo:', err);
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? todo : t)));
    }
  };

  const handleDeleteTodo = async (id: string) => {
    const previous = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));

    try {
      const res = await fetch(`/api/todos/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setTodos(previous);
      }
    } catch (err) {
      console.error('Failed to delete todo:', err);
      setTodos(previous);
    }
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListTodo className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">To-Do List</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {pendingCount} open
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
          {(['all', 'pending', 'done'] as const).map((tab) => {
            const count =
              tab === 'all' ? todos.length : tab === 'pending' ? pendingCount : doneCount;
            const label =
              tab === 'all' ? 'All' : tab === 'pending' ? 'Open' : 'Done';
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </header>

      <form onSubmit={handleAddTodo} className="mb-3 flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a task for this property..."
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newTitle.trim() || submitting}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>

      {loading ? (
        <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-400">
          Loading tasks...
        </p>
      ) : visibleTodos.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">
          {todos.length === 0
            ? 'No tasks yet. Add your first to-do above.'
            : 'No tasks match this filter.'}
        </p>
      ) : (
        <div className="space-y-2">
          {visibleTodos.map((todo) => (
            <div
              key={todo.id}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 transition-colors hover:border-slate-200"
            >
              <button
                type="button"
                onClick={() => handleToggleTodo(todo)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                {todo.completed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600" />
                )}
                <span
                  className={`truncate text-xs sm:text-sm font-medium ${
                    todo.completed
                      ? 'text-slate-400 line-through'
                      : 'text-slate-900'
                  }`}
                >
                  {todo.title}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDeleteTodo(todo.id)}
                aria-label={`Delete ${todo.title}`}
                className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
