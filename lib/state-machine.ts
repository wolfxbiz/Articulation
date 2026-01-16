import { ObjectState } from './types'
import { prisma } from './db'
import { addHours } from 'date-fns'

/**
 * State machine for the articulation process
 * Enforces sequential progression - no skipping allowed
 */

const STATE_FLOW: Record<ObjectState, ObjectState | null> = {
    START: 'ARTICULATION',
    ARTICULATION: 'AI_REVIEW',
    AI_REVIEW: 'COMPRESSION',
    COMPRESSION: 'WAIT',
    WAIT: 'RECONSTRUCTION',
    RECONSTRUCTION: 'DONE',
    DONE: null,
}

/**
 * Get the next valid state
 */
export function getNextState(currentState: ObjectState): ObjectState | null {
    return STATE_FLOW[currentState]
}

/**
 * Check if a state transition is valid
 */
export function isValidTransition(from: ObjectState, to: ObjectState): boolean {
    return STATE_FLOW[from] === to
}

/**
 * Transition object to next state
 */
export async function transitionState(
    objectId: string,
    expectedCurrentState: ObjectState
): Promise<{ success: boolean; newState: ObjectState | null; error?: string }> {
    const object = await prisma.object.findUnique({
        where: { id: objectId },
    })

    if (!object) {
        return { success: false, newState: null, error: 'Object not found' }
    }

    if (object.state !== expectedCurrentState) {
        return {
            success: false,
            newState: null,
            error: `Invalid state. Expected ${expectedCurrentState}, got ${object.state}`,
        }
    }

    const nextState = getNextState(object.state as ObjectState)
    if (!nextState) {
        return { success: false, newState: null, error: 'Already at final state' }
    }

    // Special handling for WAIT state - set waitUntil timestamp
    const updateData: any = { state: nextState }
    if (nextState === 'WAIT') {
        // Set wait period to 24 hours (can be configured)
        updateData.waitUntil = addHours(new Date(), 24)
    }

    await prisma.object.update({
        where: { id: objectId },
        data: updateData,
    })

    return { success: true, newState: nextState }
}

/**
 * Check if reconstruction is available (wait period has passed)
 */
export async function canReconstruct(objectId: string): Promise<boolean> {
    const object = await prisma.object.findUnique({
        where: { id: objectId },
    })

    if (!object || object.state !== 'WAIT') {
        return false
    }

    if (!object.waitUntil) {
        return false
    }

    return new Date() >= object.waitUntil
}

/**
 * Get current state of an object
 */
export async function getCurrentState(objectId: string): Promise<ObjectState | null> {
    const object = await prisma.object.findUnique({
        where: { id: objectId },
        select: { state: true },
    })

    return object ? (object.state as ObjectState) : null
}

/**
 * Verify user is at the correct state for a given page
 */
export async function verifyState(
    objectId: string,
    requiredState: ObjectState
): Promise<{ valid: boolean; currentState: ObjectState | null; error?: string }> {
    const currentState = await getCurrentState(objectId)

    if (!currentState) {
        return { valid: false, currentState: null, error: 'Object not found' }
    }

    if (currentState !== requiredState) {
        return {
            valid: false,
            currentState,
            error: `Cannot access this page. Current state: ${currentState}`,
        }
    }

    return { valid: true, currentState }
}
