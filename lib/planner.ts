interface PlannerInputItem {
  subject: string;
  hoursPerWeek: number;
  priority: string;
}

export interface PlannerBlockItem {
  day: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  startHour: number;
  durationMins: number;
  subject: string;
  intensity: 'deep' | 'moderate' | 'light';
}

interface QueueItem {
  subject: string;
  durationMins: number;
  intensity: PlannerBlockItem['intensity'];
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const START_HOURS = [17, 19, 18, 20, 17, 10];

export function generateWeeklyTimeBlocks(items: PlannerInputItem[]): PlannerBlockItem[] {
  const queue: QueueItem[] = items
    .slice()
    .sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)
    .flatMap((item) => {
      const sessions = Math.max(1, Math.round(item.hoursPerWeek / 2));
      const durationMins = item.priority === 'High' ? 75 : item.priority === 'Medium' ? 60 : 45;
      const intensity: PlannerBlockItem['intensity'] =
        item.priority === 'High' ? 'deep' : item.priority === 'Medium' ? 'moderate' : 'light';
      return Array.from({ length: sessions }).map(() => ({
        subject: item.subject,
        durationMins,
        intensity,
      }));
    });

  const blocks: PlannerBlockItem[] = [];

  for (let i = 0; i < queue.length; i += 1) {
    const slotDayIndex = i % DAYS.length;
    const layer = Math.floor(i / DAYS.length);
    const startHour = START_HOURS[slotDayIndex] + layer * 2;
    const startTime = `${String(startHour).padStart(2, '0')}:00`;
    const endHourFloat = startHour + queue[i].durationMins / 60;
    const endHour = Math.floor(endHourFloat);
    const endMinutes = (queue[i].durationMins % 60);
    const endTime = `${String(endHour).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;

    blocks.push({
      day: DAYS[slotDayIndex],
      dayOfWeek: slotDayIndex + 1,
      startTime,
      endTime,
      startHour,
      durationMins: queue[i].durationMins,
      subject: queue[i].subject,
      intensity: queue[i].intensity,
    });
  }

  return blocks;
}