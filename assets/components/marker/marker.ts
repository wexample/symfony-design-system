import Component from '@wexample/symfony-loader/js/Class/Component';

// A marker (marker.html.twig): to an agent (`marker.ai.yml`), named by its
// words — or, a glyph alone, by the name it carries —, its tone, and how
// many when it counts: as it was given them (MarkerExtension, `agent_said`).
export default class extends Component {
  public getAgentState(): Record<string, any> {
    const { tone = null, count = null } = this.agentSaid;

    return {
      tone,
      ...(count !== null && count !== '' ? { count } : {}),
    };
  }
}
