import { Scenery } from '../components/Scenery';

/** The sky behind the tracker. Its colours follow the time of day being shown. */
export const Scene = () => <div className="scene" aria-hidden="true"><b className="noon" /><b className="night" /><Scenery /></div>;
