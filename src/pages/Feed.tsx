import { useState } from 'react';
import EventCard from '../components/EventCard';

const sampleEvents = [
  {
    id: '1',
    imageUrl:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&q=80',
    name: 'Sunset Mixer',
    recommendationScore: 8.4,
    time: '6:00-9:00 PM',
    date: '04/22/2026',
    address: '330 De Neve Dr, Los Angeles, CA 90024',
  },
  {
    id: '2',
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80',
    name: 'Rooftop DJ Night',
    recommendationScore: 9.1,
    time: '9:00-11:30 PM',
    date: '04/24/2026',
    address: '500 S Grand Ave, Los Angeles, CA 90071',
  },
  {
    id: '3',
    name: 'Bruin Game Watch',
    recommendationScore: 7.2,
    time: '7:00-10:00 PM',
    date: '04/25/2026',
    address: '308 Westwood Plaza, Los Angeles, CA 90095',
  },
];

function Feed() {
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const toggleLiked = (id: string) =>
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="flex flex-wrap gap-6 p-6">
      {sampleEvents.map((event) => (
        <EventCard
          key={event.id}
          imageUrl={event.imageUrl}
          name={event.name}
          recommendationScore={event.recommendationScore}
          time={event.time}
          date={event.date}
          address={event.address}
          liked={!!liked[event.id]}
          onLikeToggle={() => toggleLiked(event.id)}
        />
      ))}
    </div>
  );
}

export default Feed;
