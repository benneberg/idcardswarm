import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  ONBOARDING_STORAGE_KEY,
  getOnboardingState,
  hasCompletedOnboarding,
  saveOnboardingProgress,
  markOnboardingCompleted,
  resetOnboardingState,
} from '../lib/onboarding';
import { ONBOARDING_STEPS, FAQ_CATEGORIES } from '../data/appInfoContent';
import { OnboardingStepperModal } from '../components/OnboardingStepperModal';
import { AboutInfoPage } from '../components/AboutInfoPage';
import { SettingsModal } from '../components/SettingsModal';

describe('Onboarding persistence helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts incomplete when storage is empty', () => {
    expect(hasCompletedOnboarding()).toBe(false);
    expect(getOnboardingState()).toEqual({
      completed: false,
      skipped: false,
      completedAt: null,
      lastStep: 0,
    });
  });

  it('persists step progress, completion, skip, and reset', () => {
    saveOnboardingProgress(2);
    expect(getOnboardingState().lastStep).toBe(2);
    expect(hasCompletedOnboarding()).toBe(false);

    markOnboardingCompleted(false);
    expect(hasCompletedOnboarding()).toBe(true);
    expect(getOnboardingState().completed).toBe(true);
    expect(getOnboardingState().skipped).toBe(false);
    expect(getOnboardingState().completedAt).not.toBeNull();

    resetOnboardingState();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBeNull();
    expect(hasCompletedOnboarding()).toBe(false);

    markOnboardingCompleted(true);
    expect(hasCompletedOnboarding()).toBe(true);
    expect(getOnboardingState().skipped).toBe(true);
    expect(getOnboardingState().completed).toBe(false);
  });
});

describe('OnboardingStepperModal', () => {
  it('renders current step and navigates with Next, Previous, Skip, and Get Started', async () => {
    const onStepChange = vi.fn();
    const onSkip = vi.fn();
    const onFinish = vi.fn();

    const { rerender } = render(
      <OnboardingStepperModal
        isOpen={true}
        currentStep={0}
        onStepChange={onStepChange}
        onSkip={onSkip}
        onFinish={onFinish}
      />
    );

    expect(screen.getByText(ONBOARDING_STEPS[0].title)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onStepChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: /^skip$/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);

    rerender(
      <OnboardingStepperModal
        isOpen={true}
        currentStep={ONBOARDING_STEPS.length - 1}
        onStepChange={onStepChange}
        onSkip={onSkip}
        onFinish={onFinish}
      />
    );

    expect(
      await screen.findByText(ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1].title)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /get started/i }));
    expect(onFinish).toHaveBeenCalledWith('agents');
  });
});

describe('AboutInfoPage', () => {
  it('switches across Overview, Detailed Manual, and FAQ Accordion tabs', async () => {
    const onStartOnboarding = vi.fn();
    const onNavigateView = vi.fn();

    render(
      <AboutInfoPage
        onStartOnboarding={onStartOnboarding}
        onNavigateView={onNavigateView}
      />
    );

    // Default tab: Overview
    expect(screen.getByText(/What the application is/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /launch guided tour/i }));
    expect(onStartOnboarding).toHaveBeenCalledTimes(1);

    // Switch to Detailed Manual
    fireEvent.click(screen.getByRole('tab', { name: /detailed manual/i }));
    expect(await screen.findByRole('heading', { name: /Core Concepts & Anatomy/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Running a Task Swarm Simulation/i })).toBeInTheDocument();

    // Switch to FAQ Accordion
    fireEvent.click(screen.getByRole('tab', { name: /faq/i }));
    const secondQuestion = FAQ_CATEGORIES[0].items[1].question;
    const questionBtn = await screen.findByRole('button', { name: secondQuestion });
    expect(questionBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(questionBtn);
    expect(questionBtn).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByText(FAQ_CATEGORIES[0].items[1].answer)).toBeInTheDocument();

    // Collapse it again
    fireEvent.click(questionBtn);
    expect(questionBtn).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('SettingsModal', () => {
  it('displays onboarding status and triggers replay action', () => {
    const onReplayOnboarding = vi.fn();

    render(
      <SettingsModal
        isOpen={true}
        onClose={vi.fn()}
        onboardingState={{
          completed: true,
          skipped: false,
          completedAt: '2026-12-30T10:00:00.000Z',
          lastStep: 0,
        }}
        activeRole="admin"
        onReplayOnboarding={onReplayOnboarding}
        onOpenAbout={vi.fn()}
        onOpenTeam={vi.fn()}
      />
    );

    expect(screen.getByText(/completed/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /reset & replay onboarding/i }));
    expect(onReplayOnboarding).toHaveBeenCalledTimes(1);
  });
});
