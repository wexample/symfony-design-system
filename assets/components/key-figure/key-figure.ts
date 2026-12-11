import Component from '@wexample/symfony-loader/js/Class/Component';

// A key figure (key-figure.html.twig): to an agent (`key-figure.ai.yml`),
// named by its label, and what the card says as it was given it
// (KeyFigureExtension, `agent_said`).
export default class extends Component {
  public getAgentState(): Record<string, any> {
    const { label, ...said } = this.agentSaid;

    return said;
  }

  // What it shows to be read (find_text): the figure, its label with it.
  public getAgentText(): Record<string, any>[] {
    return [this.agentSaid];
  }
}
