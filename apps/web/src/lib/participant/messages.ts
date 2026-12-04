import type { CheckOutcome, RequestState } from '@leash/shared';

/**
 * What the participant sees once the setup link no longer accepts changes.
 * Only `provisioning` is still in progress; a failed run needs the organizer.
 */
export function closedMessage(state: Exclude<RequestState, 'participant_action_required'>): {
  tone: 'info' | 'attention';
  text: string;
} {
  switch (state) {
    case 'provisioning':
      return {
        tone: 'info',
        text: 'Nothing left for you to do. Leash is setting up the agent, and the organizer will see the results. You can close this page.',
      };
    case 'completed':
      return {
        tone: 'info',
        text: 'Leash has finished setting up and checking the agent. The organizer has the results. You can close this page.',
      };
    case 'action_required':
      return {
        tone: 'attention',
        text: "Leash couldn't finish setting up or checking the agent, so this request needs attention. Contact the organizer: they can see what failed and send you a new setup link if needed.",
      };
  }
}

/**
 * The message for a check the API answered. `null` means it was verified.
 * `unavailable` (and any other non-failure) means Leash couldn't check it, not that the
 * participant did something wrong, so it never reuses the step's failure text.
 */
export function outcomeMessage(
  outcome: CheckOutcome,
  failedText: string,
): { tone: 'error' | 'info'; text: string } | null {
  if (outcome.result === 'verified') return null;
  if (outcome.result === 'failed') return { tone: 'error', text: failedText };
  return {
    tone: 'info',
    text: "Leash couldn't check this step right now. Nothing is wrong with what you did and nothing was confirmed. Try again in a few minutes.",
  };
}
