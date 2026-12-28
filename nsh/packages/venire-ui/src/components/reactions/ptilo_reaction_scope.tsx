/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_scope.dart`.
 *
 * Provides reactive context propagation for the Ptilo reaction store handle
 * and host container wrapper without AST stubs.
 */

import { context, type Accessor, type JSX } from "nsh";
import type { PtiloReactionCatalogItem } from "./ptilo_reaction_store";
import type { PtiloReactionSubject } from "./ptilo_reaction_models";

export interface PtiloReactionScopeState {
  readonly hydrated: boolean;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly activeSubject?: PtiloReactionSubject;
  readonly autoBookmarkOnReact?: boolean;
  readonly useTwitterEmojiFont?: boolean;
  readonly wheelSlotIds?: readonly string[];
  readonly onToggleReaction?: (subject: PtiloReactionSubject, subjectKey: string, emojiId: string) => void;
  readonly onSetRating?: (subject: PtiloReactionSubject, subjectKey: string, rating: number | null) => void;
  readonly onOpenPicker?: (subject: PtiloReactionSubject, subjectKey: string) => void;
}

export const PtiloReactionScopeContext = context<Accessor<PtiloReactionScopeState | null>>(
  () => null,
);

export interface PtiloReactionScopeMaybeOfProps {
  readonly fallback?: JSX.Element;
  readonly children?: (scope: PtiloReactionScopeState) => JSX.Element;
}

export interface PtiloReactionScopeHostProps {
  readonly value: Accessor<PtiloReactionScopeState | null> | PtiloReactionScopeState | null;
  readonly children?: JSX.Element;
}

/** Reads the enclosing reaction scope accessor (reactive). */
export function usePtiloReactionScope(): Accessor<PtiloReactionScopeState | null> {
  return PtiloReactionScopeContext();
}

/** Subscribes to the enclosing reaction scope and renders children when present. */
export function Tree_PtiloReactionScope_maybeOf(
  props: PtiloReactionScopeMaybeOfProps = {},
): JSX.Element | null {
  const scope = PtiloReactionScopeContext()();
  if (!scope) {
    return props.fallback ?? null;
  }
  return props.children ? props.children(scope) : null;
}

/** Reads the current reaction scope snapshot without forcing wrapper chrome. */
export function Tree_PtiloReactionScope_readMaybeOf(
  props: PtiloReactionScopeMaybeOfProps = {},
): JSX.Element | null {
  const scope = PtiloReactionScopeContext()();
  if (!scope) {
    return props.fallback ?? null;
  }
  return props.children ? props.children(scope) : null;
}

/** Context host wrapper matching `_PtiloReactionScopeHostState.build`. */
export function Tree__PtiloReactionScopeHostState_build(
  props: PtiloReactionScopeHostProps,
): JSX.Element {
  const accessor: Accessor<PtiloReactionScopeState | null> =
    typeof props.value === "function"
      ? (props.value as Accessor<PtiloReactionScopeState | null>)
      : () => props.value as PtiloReactionScopeState | null;

  return (
    <PtiloReactionScopeContext.Provider value={accessor}>
      {props.children ?? null}
    </PtiloReactionScopeContext.Provider>
  );
}
