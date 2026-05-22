from langgraph.graph import StateGraph, START, END
from graph.state import AgentState
from agents.context_agent import context_agent
from agents.review_agent import review_agent
from agents.validator_agent import validator_agent

def create_review_graph():
    """
    Creates and compiles the StateGraph workflow containing:
    Context Agent -> Review Agent -> Validator Agent.
    
    This linear structure is easy for beginners to understand and test,
    while fully leveraging shared AgentState updates.
    """
    # 1. Initialize the StateGraph with our AgentState structure
    workflow = StateGraph(AgentState)

    # 2. Add each agent as a node in the graph
    workflow.add_node("context_agent", context_agent)
    workflow.add_node("review_agent", review_agent)
    workflow.add_node("validator_agent", validator_agent)

    # 3. Define the sequential edges
    workflow.add_edge(START, "context_agent")
    workflow.add_edge("context_agent", "review_agent")
    workflow.add_edge("review_agent", "validator_agent")
    workflow.add_edge("validator_agent", END)

    # 4. Compile the workflow so it's ready to execute
    app = workflow.compile()
    return app

# Expose compiled instance
review_graph = create_review_graph()
