// The loader's AgentToolError, kept as it is: a code and the facts beside it.
export default class AgentToolError extends Error {
  constructor(code, facts = {}) {
    super(code);
    this.code = code;
    this.facts = facts;
  }

  answer() {
    return { ...this.facts, error: this.code };
  }
}
