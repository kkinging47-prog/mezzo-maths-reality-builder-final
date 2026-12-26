import { Link, useParams, useSearchParams } from 'react-router-dom';
import PageShell from '../components/PageShell';
import MissionEngine from '../components/MissionEngine';
import FootbridgeProjectEngineV2 from '../components/FootbridgeProjectEngineV2';
import ProblemProject from '../projects/ProblemProject';
import { findProject } from '../data/projects';

export default function ProjectPage() {
  const { projectId } = useParams();
  const project = findProject(projectId);
  const [params]=useSearchParams();
  if(projectId && ['footbridge-stream','smart-car-parking-system'].includes(projectId)&&params.get('classic')!=='1')return <ProblemProject key={projectId} mission={projectId==='footbridge-stream'?'bridge':'parking'}/>;

  if (!project) {
    return (
      <PageShell>
        <section className="section empty-state card">
          <h1>Project not found</h1>
          <p>This project is not active yet. Go back to the maths worlds and select a beginner mission.</p>
          <Link className="btn btn-primary" to="/student/worlds">Back to worlds</Link>
        </section>
      </PageShell>
    );
  }

  if (project.id === 'footbridge-stream') {
    return (
      <PageShell>
        <section className="section no-top">
          <Link className="btn btn-ghost" to="/lab?topic=trigonometry">Practise bridge mathematics in the lab</Link>
          <FootbridgeProjectEngineV2 />
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="section project-hero">
        <div>
          <span className="eyebrow">{project.level} · {project.age}</span>
          <h1>{project.title}</h1>
          <p>{project.description}</p>
          <div className="tag-row">
            {project.maths.map((item) => <span key={item}>{item}</span>)}
          </div>
        </div>
      </section>
      <section className="section no-top">
        {project.id==='smart-car-parking-system'&&<Link className="btn btn-ghost" to="/lab?topic=transformations">Practise parking mathematics in the lab</Link>}
        <MissionEngine project={project} />
      </section>
    </PageShell>
  );
}

