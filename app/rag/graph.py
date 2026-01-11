import json
from langgraph.graph import END, StateGraph, START
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage
from app.rag.state import AgentState
from app.rag.retriever import VectorManager
from app.rag.prompts import GRADER_PROMPT, SYNTHESIZER_PROMPT

class PDFGraph:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4o", temperature=0)
        self.vm = VectorManager()
        workflow = StateGraph(AgentState)
        workflow.add_node("retrieve", self.retrieve_node)
        workflow.add_node("grade", self.grade_node)
        workflow.add_node("generate", self.generate_node)
        workflow.add_edge(START, "retrieve")
        workflow.add_edge("retrieve", "grade")
        workflow.add_conditional_edges(
            "grade",
            self.decide_to_generate,
            {
                "generate": "generate",
                "rewrite": "retrieve" 
            }
        )
        workflow.add_edge("generate", END)
        
        self.app = workflow.compile()

    async def retrieve_node(self, state: AgentState):
        """
        Executes Hierarchical RAG, extracts coordinate metadata, 
        and captures transient search previews.
        """
        new_steps = state.get("steps", []) + ["🔍 Searching document for relevant sections..."]
        docs = self.vm.get_context(state["query"])
        search_previews = [f"Found: {d.page_content[:100]}..." for d in docs]
        
        citations = []
        for d in docs:
            if "page" in d.metadata and "bbox" in d.metadata:
                citations.append({
                    "page": d.metadata["page"],
                    "bbox": d.metadata["bbox"] 
                })
                
        return {
            "documents": docs, 
            "steps": new_steps, 
            "citations": citations,
            "search_previews": search_previews 
        }

    async def grade_node(self, state: AgentState):
        """
        Quality control node to ensure the retrieved context is actually useful.
        """
        if not state["documents"]:
            return {"is_relevant": False, "steps": state["steps"] + ["⚠️ No relevant documents found."]}

        context_txt = state["documents"][0].page_content
        prompt = GRADER_PROMPT.format(question=state["query"], context=context_txt)
        
        res = await self.llm.ainvoke([HumanMessage(content=prompt)])
        relevant = "yes" in res.content.lower()
        
        status = " Found relevant information. Analyzing..." if relevant else " Low relevance. Refinement needed."
        return {"is_relevant": relevant, "steps": state["steps"] + [status]}

    def decide_to_generate(self, state: AgentState):
        """Determines whether to proceed to answer or try another search."""
        return "generate" 

    async def generate_node(self, state: AgentState):
        context_formatted = ""
        for i, d in enumerate(state["documents"]):
            page_num = d.metadata.get("page", "Unknown")
            context_formatted += f"--- [Source {i+1} (Page {page_num})] ---\n{d.page_content}\n\n"

        prompt = SYNTHESIZER_PROMPT.format(context=context_formatted, question=state["query"])
        res = await self.llm.ainvoke([HumanMessage(content=prompt)])
        answer = res.content

        refined_citations = []
        for doc in state["documents"]:
            word_map = json.loads(doc.metadata.get("word_map", "[]"))
            page = doc.metadata.get("page")
            
            relevant_bboxes = [
                w["bbox"] for w in word_map 
                if w["text"].lower() in answer.lower() and len(w["text"]) > 2
            ]
            
            if relevant_bboxes:
                refined_citations.append({
                    "page": page,
                    "bboxes": relevant_bboxes 
                })

        return {
            "generation": answer, 
            "steps": state["steps"] + [" Response complete."],
            "citations": refined_citations 
        }