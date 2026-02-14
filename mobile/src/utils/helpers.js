export const formatDate = (date) => {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

export const formatDateDisplay = (date) => {
  const d = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateOnly = new Date(d);
  dateOnly.setHours(0, 0, 0, 0);

  const diff = Math.floor((today - dateOnly) / (1000 * 60 * 60 * 24));

  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff === -1) return 'Tomorrow';

  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

export const getMotivationalMessage = (percentage) => {
  if (percentage === 0) return "Let's start tracking today!";
  if (percentage < 25) return 'Great start, keep going!';
  if (percentage < 50) return "You're on track!";
  if (percentage < 75) return 'More than halfway there!';
  if (percentage < 100) return 'Almost at your goal!';
  if (percentage === 100) return 'Perfect! Goal achieved!';
  return 'Over your target, be mindful!';
};

export const calculateProgress = (current, target) => {
  if (target === 0) return 0;
  return Math.min(Math.round((current / target) * 100), 100);
};

export const abbreviateNumber = (num) => {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};
