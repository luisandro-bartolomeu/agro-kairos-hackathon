const STORAGE_KEY = 'agrokairos.tourSeen.v1';

export function hasSeenTour() {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markTourSeen() {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.setItem(STORAGE_KEY, 'true');
    }
  } catch {
    // Ignore restricted storage environments.
  }
}

export const TOUR_STEPS_BY_MODE = Object.freeze({
  map: [
    {
      id: 'tabs',
      selector: '[data-tour="workspace-tabs"]',
      titleKey: 'tour.steps.tabsTitle',
      bodyKey: 'tour.steps.tabsBody',
    },
    {
      id: 'filters',
      selector: '[data-tour="explorer-filters"]',
      titleKey: 'tour.steps.filtersTitle',
      bodyKey: 'tour.steps.filtersBody',
    },
    {
      id: 'map',
      selector: '[data-tour="map-canvas"]',
      titleKey: 'tour.steps.mapTitle',
      bodyKey: 'tour.steps.mapBody',
    },
    {
      id: 'audio',
      selector: '[data-tour="audio-summary"]',
      titleKey: 'tour.steps.audioTitle',
      bodyKey: 'tour.steps.audioBody',
    },
  ],
  cycle: [
    {
      id: 'tabs',
      selector: '[data-tour="workspace-tabs"]',
      titleKey: 'tour.steps.tabsTitle',
      bodyKey: 'tour.steps.tabsBody',
    },
    {
      id: 'filters',
      selector: '[data-tour="explorer-filters"]',
      titleKey: 'tour.steps.filtersTitle',
      bodyKey: 'tour.steps.filtersBody',
    },
    {
      id: 'ring',
      selector: '[data-tour="cycle-ring"]',
      titleKey: 'tour.steps.ringTitle',
      bodyKey: 'tour.steps.ringBody',
    },
    {
      id: 'calendar',
      selector: '[data-tour="cycle-calendar"]',
      titleKey: 'tour.steps.calendarTitle',
      bodyKey: 'tour.steps.calendarBody',
    },
    {
      id: 'audio',
      selector: '[data-tour="audio-summary"]',
      titleKey: 'tour.steps.audioTitle',
      bodyKey: 'tour.steps.audioBody',
    },
  ],
  consultation: [
    {
      id: 'tabs',
      selector: '[data-tour="workspace-tabs"]',
      titleKey: 'tour.steps.tabsTitle',
      bodyKey: 'tour.steps.tabsBody',
    },
    {
      id: 'form',
      selector: '[data-tour="consultation-form"]',
      titleKey: 'tour.steps.formTitle',
      bodyKey: 'tour.steps.formBody',
    },
    {
      id: 'results',
      selector: '[data-tour="consultation-results"]',
      titleKey: 'tour.steps.resultsTitle',
      bodyKey: 'tour.steps.resultsBody',
    },
  ],
});
