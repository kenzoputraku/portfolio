export type DestinationId = 'about' | 'experience' | 'projects' | 'education' | 'skills' | 'contact';

export interface Destination {
  id: DestinationId;
  name: string;
  title: string;
  subtitle: string;
  color: string;
  position: [number, number, number];
  radius: number;
}

export const destinations: Destination[] = [
  { id: 'about', name: 'The beginning', title: 'About me', subtitle: 'A little about the person behind the code.', color: '#9cf5df', position: [0, 22, -45], radius: 23 },
  { id: 'projects', name: 'The workshop', title: 'Projects', subtitle: 'Ideas brought into the real world.', color: '#afbbff', position: [-94, 43, -122], radius: 26 },
  { id: 'experience', name: 'The ascent', title: 'Experience', subtitle: 'The teams, challenges, and things I have built.', color: '#f3ce8c', position: [92, 58, -156], radius: 30 },
  { id: 'education', name: 'The observatory', title: 'Education', subtitle: 'Where curiosity found its foundations.', color: '#9dd7ff', position: [-49, 77, -276], radius: 23 },
  { id: 'skills', name: 'The forge', title: 'Skills', subtitle: 'The tools I use to make things happen.', color: '#eda6e0', position: [139, 31, -326], radius: 22 },
  { id: 'contact', name: 'The horizon', title: 'Contact', subtitle: 'Every good adventure starts with a hello.', color: '#f3b9a2', position: [-145, 36, -377], radius: 26 },
];
