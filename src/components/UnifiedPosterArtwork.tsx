import type { projects } from '../data/portfolio';
import ProjectPosterArtwork from './ProjectPosterArtwork';

type Project = (typeof projects)[number];

export default function UnifiedPosterArtwork({ project }: { project: Project }) {
  return <ProjectPosterArtwork artwork={project.id} />;
}
