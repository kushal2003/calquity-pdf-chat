import json
from typing import List
from pydantic import BaseModel, Field
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

class ChunkAnalysis(BaseModel):
    summary: str = Field(description="A concise summary of the chunk in 150-200 words.")
    title: str = Field(description="A relevant, short (5-15 words) title for the chunk.")
    keywords: List[str] = Field(description="A list of important keywords/concepts (min 5, max 15).")
    emotion: str = Field(description="A single word or phrase describing the overall emotion or tone.")
    questions: List[str] = Field(description="A list of 10 well-phrased, insightful, diverse questions.")

class MetadataEnricher:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4o", temperature=0)
        
        self.structured_llm = self.llm.with_structured_output(ChunkAnalysis)
        
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", """You are a precise assistant for document chunk analysis.
Given the following document chunk, follow these instructions:
- Output your response strictly as a single valid JSON object.
- Do not add any explanatory text, instructions, or stray characters outside the JSON.
- The JSON must have the following keys:
    "summary": A concise summary of the chunk in 150-200 words.
    "title": A relevant, short (5-15 words) title for the chunk.
    "keywords": A list of important keywords/concepts present in the chunk (minimum 5, maximum 15).
    "emotion": A single word or phrase describing the overall emotion or tone.
    "questions": A list of 10 well-phrased, insightful, diverse questions someone might ask about the content of the chunk, covering factual, analytical, and conceptual aspects.

Your output MUST be a single valid JSON object containing all these keys. If a field cannot be filled, use "" for text or [] for empty lists."""),
            ("human", 'Example Input Chunk:\n"""\nIndia’s rapid technological progress, diversity, and cultural richness have propelled it onto the global stage. Recent achievements in space research, pharmacy, and information technology are notable. India’s population, varied religions, and pluralistic traditions make it a unique mosaic of civilization. Despite challenges such as poverty and environmental pressures, the country continues to advance with optimism and resilience. Festivals, classical dance forms, and cuisine add vibrancy to daily life.\n"""\n\nExample Output (strict JSON):\n{{\n  "summary": "India has emerged as a global leader through its technological advancements in areas such as space research and pharmaceuticals, powered by its rich cultural heritage and immense diversity. The country’s pluralistic traditions are reflected in a variety of religions, festivals, and classical arts. Continued progress occurs despite enduring challenges like poverty and environmental difficulties, with optimism and resilience remaining prevalent. Indian cuisine and arts contribute vivid flavors and beauty to daily life.",\n  "title": "India\'s Diversity and Technological Progress",\n  "keywords": ["India", "technology", "space research", "pharmacy", "information technology", "cultural heritage", "diversity", "religions", "pluralism", "festivals", "classical dance", "cuisine", "poverty", "environment", "resilience"],\n  "emotion": "optimistic",\n  "questions": [\n    "What technological achievements has India made in recent years?",\n    "How does India\'s cultural diversity shape its society?",\n    "What challenges do poverty and environmental issues pose for India?",\n    "Why are Indian festivals important to its pluralistic culture?",\n    "In what way has space research contributed to India\'s global image?",\n    "How do classical dance and cuisine enrich daily life in India?",\n    "What role do pharmacy advancements play in India\'s progress?",\n    "Why is optimism significant for Indian society?",\n    "How does India balance tradition with modern progress?",\n    "What factors contribute to India\'s resilience in adversity?"\n  ]\n}}\n\nNow, analyze this specific chunk:\n{text}')
        ])

    async def enrich(self, text: str):
        chain = self.prompt | self.structured_llm
        try:
            result = await chain.ainvoke({"text": text})
            return result.dict()
        except Exception as e:
            print(f" Enrichment Error: {e}")
            return {
                "summary": "",
                "title": "",
                "keywords": [],
                "emotion": "neutral",
                "questions": []
            }