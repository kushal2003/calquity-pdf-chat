


from typing import List, TypedDict, Annotated
from langchain_core.messages import BaseMessage
from langchain_core.documents import Document
import operator

def add_messages(left: list, right: list):
    return left + right

class AgentState(TypedDict):
    query: str
    generation: str
    documents: List[any]
    steps: Annotated[List[str], operator.add]
    citations: List[dict]
    search_previews: List[str]