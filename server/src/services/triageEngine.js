const BASE_SEVERITY = {
  critical: 80,
  high: 55,
  medium: 30,
};

const CATEGORY_BOOST = {
  fire: 15,
  safewalk_timeout: 15,
  medical: 14,
  street_crime: 14,
  security: 12,
  harassment: 12,
  domestic: 12,
  road_accident: 10,
  flood_hazard: 9,
  stranded_night: 8,
  vehicle_breakdown: 6,
  custom: 10,
};

export function defaultSeverityForCategory(category) {
  switch (category) {
    case 'fire':
    case 'medical':
    case 'security':
    case 'street_crime':
    case 'harassment':
    case 'domestic':
    case 'safewalk_timeout':
      return 'critical';
    case 'road_accident':
    case 'flood_hazard':
    case 'stranded_night':
    case 'custom':
      return 'high';
    case 'vehicle_breakdown':
      return 'medium';
    default:
      return 'high';
  }
}

export function computePriorityScore(incident) {
  if (!incident) return 0;
  if (incident.status === 'resolved' || incident.status === 'cancelled') {
    return 0;
  }
  const base = BASE_SEVERITY[incident.severity] ?? 55;
  const cat = CATEGORY_BOOST[incident.category] ?? 8;
  const stealth = incident.stealthMode ? 10 : 0;
  const createdMs = new Date(incident.createdAt || Date.now()).getTime();
  const waitMinutes = Math.max(0, (Date.now() - createdMs) / 60000);
  const waitBoost = Math.min(40, Math.floor(waitMinutes * 2));
  return base + cat + stealth + waitBoost;
}

export function sortIncidentsByPriority(incidents) {
  const rankStatus = (status) => {
    switch (status) {
      case 'active':
        return 0;
      case 'dispatched':
        return 1;
      case 'en_route':
        return 2;
      case 'arrived':
        return 3;
      case 'resolved':
        return 4;
      case 'cancelled':
        return 5;
      default:
        return 6;
    }
  };

  return [...incidents]
    .map((inc) => ({
      ...inc,
      priorityScore: computePriorityScore(inc),
    }))
    .sort((a, b) => {
      const aClosed = a.status === 'resolved' || a.status === 'cancelled';
      const bClosed = b.status === 'resolved' || b.status === 'cancelled';
      if (aClosed !== bClosed) return aClosed ? 1 : -1;
      if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
      const ra = rankStatus(a.status);
      const rb = rankStatus(b.status);
      if (ra !== rb) return ra - rb;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
}
