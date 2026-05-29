"""
Graph Neural Network for path prediction.
A simplified GNN implementation using message passing.
"""

import numpy as np
from typing import List, Dict, Tuple, Optional, Any
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class GNNStep:
    """Represents a step in GNN computation."""
    layer: int
    node: int
    embedding: List[float]
    aggregated: List[float]
    attention_weights: Optional[Dict[int, float]] = None

    def to_dict(self) -> dict:
        return {
            "layer": self.layer,
            "node": self.node,
            "embedding": self.embedding[:5],  # First 5 dims
            "aggregated": self.aggregated[:5],
            "attention_weights": self.attention_weights,
        }


@dataclass
class GNNResult:
    """Result of GNN prediction."""
    path: List[int]
    confidence: float
    node_scores: Dict[int, float]
    embeddings_computed: int
    layers_used: int
    steps: List[GNNStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "path": self.path,
            "confidence": self.confidence,
            "node_scores": dict(list(self.node_scores.items())[:20]),
            "embeddings_computed": self.embeddings_computed,
            "layers_used": self.layers_used,
            "path_length": len(self.path),
            "steps": [s.to_dict() for s in self.steps],
        }


class SimpleGNN:
    """
    Simplified Graph Neural Network for pathfinding.

    Uses message passing to learn node embeddings that capture:
    - Node position in graph
    - Connectivity patterns
    - Distance to target

    This is a conceptual implementation - production would use PyTorch/TF.
    """

    def __init__(
        self,
        graph: nx.MultiDiGraph,
        embedding_dim: int = 16,
        num_layers: int = 3,
        aggregation: str = "mean",
    ):
        self.graph = graph
        self.embedding_dim = embedding_dim
        self.num_layers = num_layers
        self.aggregation = aggregation

        # Initialize node embeddings
        self.embeddings: Dict[int, np.ndarray] = {}
        self.node_list = list(graph.nodes())
        self.node_to_idx = {n: i for i, n in enumerate(self.node_list)}

        # Initialize with positional features
        self._initialize_embeddings()

        # Learnable weights (simplified - normally trained)
        np.random.seed(42)
        self.W_layers = [
            np.random.randn(embedding_dim, embedding_dim) * 0.1
            for _ in range(num_layers)
        ]
        self.W_attention = np.random.randn(embedding_dim * 2, 1) * 0.1

    def _initialize_embeddings(self):
        """Initialize node embeddings with structural features."""
        for node in self.node_list:
            data = self.graph.nodes[node]

            # Features: normalized position, degree, centrality
            lat = data.get("y", 0)
            lng = data.get("x", 0)
            degree = self.graph.degree(node)

            # Normalize
            lat_norm = (lat - 12.93) / 0.02  # Koramangala range
            lng_norm = (lng - 77.62) / 0.02

            # Create feature vector
            features = np.zeros(self.embedding_dim)
            features[0] = lat_norm
            features[1] = lng_norm
            features[2] = np.log1p(degree) / 5
            features[3:] = np.random.randn(self.embedding_dim - 3) * 0.01

            self.embeddings[node] = features

    def _aggregate_neighbors(
        self,
        node: int,
        use_attention: bool = True,
    ) -> Tuple[np.ndarray, Dict[int, float]]:
        """Aggregate neighbor embeddings using attention."""
        neighbors = list(self.graph.neighbors(node))

        if not neighbors:
            return np.zeros(self.embedding_dim), {}

        node_emb = self.embeddings[node]
        neighbor_embs = np.array([self.embeddings[n] for n in neighbors])

        if use_attention:
            # Simple attention mechanism
            attention_weights = {}
            scores = []

            for i, neighbor in enumerate(neighbors):
                # Concatenate node and neighbor embeddings
                concat = np.concatenate([node_emb, neighbor_embs[i]])
                # Score through attention weights
                score = float(np.tanh(concat @ self.W_attention))
                scores.append(score)

            # Softmax
            scores = np.array(scores)
            exp_scores = np.exp(scores - np.max(scores))
            attention = exp_scores / (exp_scores.sum() + 1e-8)

            for i, neighbor in enumerate(neighbors):
                attention_weights[neighbor] = float(attention[i])

            # Weighted aggregation
            aggregated = np.sum(neighbor_embs * attention[:, np.newaxis], axis=0)
        else:
            attention_weights = {n: 1.0 / len(neighbors) for n in neighbors}
            if self.aggregation == "mean":
                aggregated = np.mean(neighbor_embs, axis=0)
            elif self.aggregation == "sum":
                aggregated = np.sum(neighbor_embs, axis=0)
            else:
                aggregated = np.max(neighbor_embs, axis=0)

        return aggregated, attention_weights

    def forward(
        self,
        target: int,
        max_nodes: int = 500,
        record_steps: bool = False,
    ) -> Tuple[Dict[int, np.ndarray], List[GNNStep]]:
        """
        Forward pass through GNN layers.

        Computes embeddings that capture distance/relevance to target.
        """
        steps: List[GNNStep] = []
        nodes = self.node_list[:max_nodes]

        # Add target information to embeddings
        target_emb = self.embeddings[target].copy()
        for node in nodes:
            # Add distance-to-target signal
            node_emb = self.embeddings[node]
            diff = target_emb - node_emb
            self.embeddings[node] = node_emb + 0.1 * diff

        # Message passing layers
        for layer in range(self.num_layers):
            new_embeddings = {}

            for node in nodes:
                # Aggregate neighbor messages
                aggregated, attention = self._aggregate_neighbors(node)

                # Combine with self-embedding
                combined = self.embeddings[node] + aggregated

                # Transform through layer weights
                transformed = np.tanh(combined @ self.W_layers[layer])
                new_embeddings[node] = transformed

                if record_steps and layer == self.num_layers - 1:
                    steps.append(GNNStep(
                        layer=layer,
                        node=node,
                        embedding=transformed.tolist(),
                        aggregated=aggregated.tolist(),
                        attention_weights=attention,
                    ))

            # Update embeddings
            for node in nodes:
                self.embeddings[node] = new_embeddings[node]

        return {n: self.embeddings[n] for n in nodes}, steps

    def compute_path_scores(
        self,
        source: int,
        target: int,
        embeddings: Dict[int, np.ndarray],
    ) -> Dict[int, float]:
        """
        Compute path relevance scores for each node.

        Higher score = more likely to be on optimal path.
        """
        scores = {}
        target_emb = embeddings.get(target, np.zeros(self.embedding_dim))
        source_emb = embeddings.get(source, np.zeros(self.embedding_dim))

        # Direction vector from source to target
        direction = target_emb - source_emb
        direction_norm = np.linalg.norm(direction) + 1e-8

        for node, emb in embeddings.items():
            # Score based on alignment with direction
            node_direction = emb - source_emb
            alignment = np.dot(node_direction, direction) / direction_norm

            # Distance to target in embedding space
            dist_to_target = np.linalg.norm(target_emb - emb)

            # Combined score (higher = better)
            score = alignment - 0.5 * dist_to_target
            scores[node] = float(score)

        return scores

    def predict_path(
        self,
        source: int,
        target: int,
        embeddings: Dict[int, np.ndarray],
        scores: Dict[int, float],
        max_steps: int = 100,
    ) -> Tuple[List[int], float]:
        """
        Predict path using learned embeddings and scores.

        Uses greedy selection based on neighbor scores.
        """
        path = [source]
        current = source
        visited = {source}
        total_confidence = 0.0

        for _ in range(max_steps):
            if current == target:
                break

            neighbors = list(self.graph.neighbors(current))
            unvisited = [n for n in neighbors if n not in visited]

            if not unvisited:
                # Backtrack or terminate
                break

            # Select neighbor with highest score
            neighbor_scores = {n: scores.get(n, -float("inf")) for n in unvisited}
            best_neighbor = max(neighbor_scores, key=neighbor_scores.get)
            best_score = neighbor_scores[best_neighbor]

            path.append(best_neighbor)
            visited.add(best_neighbor)
            total_confidence += best_score
            current = best_neighbor

        avg_confidence = total_confidence / len(path) if path else 0
        return path, avg_confidence


def gnn_pathfinding(
    graph: nx.MultiDiGraph,
    source: int,
    target: int,
    embedding_dim: int = 16,
    num_layers: int = 3,
    max_nodes: int = 500,
    record_steps: bool = True,
) -> GNNResult:
    """
    Find path using Graph Neural Network.

    Args:
        graph: NetworkX graph
        source: Start node
        target: Destination node
        embedding_dim: Dimension of node embeddings
        num_layers: Number of GNN layers
        max_nodes: Maximum nodes to process
        record_steps: Whether to record computation steps
    """
    gnn = SimpleGNN(
        graph,
        embedding_dim=embedding_dim,
        num_layers=num_layers,
    )

    # Forward pass to compute embeddings
    embeddings, steps = gnn.forward(
        target,
        max_nodes=max_nodes,
        record_steps=record_steps,
    )

    # Compute path scores
    scores = gnn.compute_path_scores(source, target, embeddings)

    # Predict path
    path, confidence = gnn.predict_path(
        source, target, embeddings, scores
    )

    return GNNResult(
        path=path,
        confidence=confidence,
        node_scores=scores,
        embeddings_computed=len(embeddings),
        layers_used=num_layers,
        steps=steps if record_steps else [],
    )


class GraphAttentionNetwork(SimpleGNN):
    """
    Graph Attention Network (GAT) variant.
    Uses multi-head attention for neighbor aggregation.
    """

    def __init__(
        self,
        graph: nx.MultiDiGraph,
        embedding_dim: int = 16,
        num_layers: int = 3,
        num_heads: int = 4,
    ):
        super().__init__(graph, embedding_dim, num_layers)
        self.num_heads = num_heads

        # Multi-head attention weights
        head_dim = embedding_dim // num_heads
        self.W_heads = [
            np.random.randn(embedding_dim, head_dim) * 0.1
            for _ in range(num_heads)
        ]

    def _multi_head_attention(
        self,
        node: int,
    ) -> Tuple[np.ndarray, Dict[int, float]]:
        """Multi-head attention aggregation."""
        neighbors = list(self.graph.neighbors(node))

        if not neighbors:
            return np.zeros(self.embedding_dim), {}

        node_emb = self.embeddings[node]
        neighbor_embs = [self.embeddings[n] for n in neighbors]

        head_outputs = []
        all_attention = {}

        for h, W_h in enumerate(self.W_heads):
            # Project to head dimension
            node_proj = node_emb @ W_h
            neighbor_projs = [emb @ W_h for emb in neighbor_embs]

            # Compute attention scores
            scores = [
                np.dot(node_proj, n_proj) / np.sqrt(len(node_proj))
                for n_proj in neighbor_projs
            ]

            # Softmax
            scores = np.array(scores)
            attention = np.exp(scores - np.max(scores))
            attention = attention / (attention.sum() + 1e-8)

            # Weighted sum
            head_output = sum(
                a * proj for a, proj in zip(attention, neighbor_projs)
            )
            head_outputs.append(head_output)

            # Store attention for first head
            if h == 0:
                for i, n in enumerate(neighbors):
                    all_attention[n] = float(attention[i])

        # Concatenate heads
        aggregated = np.concatenate(head_outputs)

        return aggregated, all_attention
