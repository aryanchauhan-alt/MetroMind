"""
Knapsack Problem algorithms.
Used for: Resource allocation, budget optimization, cargo loading
Applied to urban planning: selecting which roads to maintain given budget
"""

from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass, field
import networkx as nx


@dataclass
class KnapsackItem:
    """Represents an item for the knapsack problem."""
    id: str
    weight: float
    value: float
    name: Optional[str] = None

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "weight": self.weight,
            "value": self.value,
            "name": self.name,
            "ratio": self.value / self.weight if self.weight > 0 else 0,
        }


@dataclass
class KnapsackStep:
    """Represents a single step in knapsack solving."""
    item_index: int
    current_weight: float
    current_value: float
    selected_items: List[str]
    action: str  # "include", "exclude", "complete"
    dp_state: Optional[List[List[float]]] = None

    def to_dict(self) -> dict:
        return {
            "item_index": self.item_index,
            "current_weight": self.current_weight,
            "current_value": self.current_value,
            "selected_items": self.selected_items.copy(),
            "action": self.action,
            "num_selected": len(self.selected_items),
        }


@dataclass
class KnapsackResult:
    """Result of knapsack algorithm."""
    selected_items: List[KnapsackItem]
    total_weight: float
    total_value: float
    capacity_used: float
    all_items: List[KnapsackItem] = field(default_factory=list)
    steps: List[KnapsackStep] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "selected_items": [item.to_dict() for item in self.selected_items],
            "total_weight": self.total_weight,
            "total_value": self.total_value,
            "capacity_used": self.capacity_used,
            "num_items": len(self.selected_items),
            "all_items": [item.to_dict() for item in self.all_items],
            "steps": [s.to_dict() for s in self.steps],
        }


def knapsack_01_dp(
    items: List[KnapsackItem],
    capacity: float,
    record_steps: bool = True,
) -> KnapsackResult:
    """
    0/1 Knapsack using Dynamic Programming.
    Each item can be included at most once.
    Time: O(n * capacity), Space: O(n * capacity)
    """
    n = len(items)

    # Scale capacity if needed (DP requires integer capacity)
    scale = 1
    if capacity < 100:
        scale = 100
    int_capacity = int(capacity * scale)
    int_weights = [int(item.weight * scale) for item in items]

    # DP table
    dp = [[0.0] * (int_capacity + 1) for _ in range(n + 1)]

    steps: List[KnapsackStep] = []

    # Fill DP table
    for i in range(1, n + 1):
        item = items[i - 1]
        w = int_weights[i - 1]

        for c in range(int_capacity + 1):
            # Don't include item
            dp[i][c] = dp[i - 1][c]

            # Include item if possible
            if w <= c and dp[i - 1][c - w] + item.value > dp[i][c]:
                dp[i][c] = dp[i - 1][c - w] + item.value

        if record_steps and i % max(1, n // 20) == 0:
            steps.append(KnapsackStep(
                item_index=i,
                current_weight=0,
                current_value=dp[i][int_capacity],
                selected_items=[],
                action="include",
            ))

    # Backtrack to find selected items
    selected = []
    c = int_capacity
    for i in range(n, 0, -1):
        if dp[i][c] != dp[i - 1][c]:
            selected.append(items[i - 1])
            c -= int_weights[i - 1]

    selected.reverse()
    total_weight = sum(item.weight for item in selected)
    total_value = sum(item.value for item in selected)

    if record_steps:
        steps.append(KnapsackStep(
            item_index=n,
            current_weight=total_weight,
            current_value=total_value,
            selected_items=[item.id for item in selected],
            action="complete",
        ))

    return KnapsackResult(
        selected_items=selected,
        total_weight=total_weight,
        total_value=total_value,
        capacity_used=total_weight / capacity if capacity > 0 else 0,
        all_items=items,
        steps=steps if record_steps else [],
    )


def knapsack_greedy(
    items: List[KnapsackItem],
    capacity: float,
    record_steps: bool = True,
) -> KnapsackResult:
    """
    Greedy knapsack (fractional approximation for 0/1).
    Sorts by value/weight ratio and greedily selects.
    Fast but not optimal for 0/1 knapsack.
    """
    # Sort by value-to-weight ratio
    sorted_items = sorted(
        items,
        key=lambda x: x.value / x.weight if x.weight > 0 else 0,
        reverse=True
    )

    selected = []
    current_weight = 0.0
    current_value = 0.0
    steps: List[KnapsackStep] = []

    for item in sorted_items:
        if current_weight + item.weight <= capacity:
            selected.append(item)
            current_weight += item.weight
            current_value += item.value

            if record_steps:
                steps.append(KnapsackStep(
                    item_index=len(selected),
                    current_weight=current_weight,
                    current_value=current_value,
                    selected_items=[i.id for i in selected],
                    action="include",
                ))
        elif record_steps:
            steps.append(KnapsackStep(
                item_index=len(selected),
                current_weight=current_weight,
                current_value=current_value,
                selected_items=[i.id for i in selected],
                action="exclude",
            ))

    if record_steps:
        steps.append(KnapsackStep(
            item_index=len(items),
            current_weight=current_weight,
            current_value=current_value,
            selected_items=[i.id for i in selected],
            action="complete",
        ))

    return KnapsackResult(
        selected_items=selected,
        total_weight=current_weight,
        total_value=current_value,
        capacity_used=current_weight / capacity if capacity > 0 else 0,
        all_items=items,
        steps=steps if record_steps else [],
    )


def roads_to_knapsack_items(
    graph: nx.MultiDiGraph,
    budget_weight: str = "length",
    value_attribute: str = "lanes",
    max_edges: int = 50,
) -> List[KnapsackItem]:
    """
    Convert road edges to knapsack items.
    Weight = cost to maintain (e.g., length)
    Value = importance (e.g., traffic volume, connectivity)
    """
    items = []
    seen_edges = set()

    for i, (u, v, data) in enumerate(list(graph.edges(data=True))):
        edge_key = tuple(sorted([u, v]))
        if edge_key in seen_edges:
            continue
        seen_edges.add(edge_key)
        
        weight = data.get(budget_weight, 100)
        # Estimate value based on available attributes
        value = data.get(value_attribute, 1)
        if value is None:
            value = 1

        # Convert to float
        try:
            value = float(value)
        except (TypeError, ValueError):
            value = 1.0

        name = data.get("name", f"Road {u}-{v}")
        if isinstance(name, list):
            name = name[0] if name else f"Road {u}-{v}"

        item_weight = max(10, float(weight) * 2)
        item_value = max(10, (value * 50) + float(weight))

        items.append(KnapsackItem(
            id=f"edge_{i}_{u}_{v}",
            weight=round(item_weight),
            value=round(item_value),
            name=name,
        ))

        if len(items) >= max_edges:
            break

    return items


def optimize_road_maintenance(
    graph: nx.MultiDiGraph,
    budget: float,
    algorithm: str = "dp",
    max_edges: int = 50,
    record_steps: bool = True,
) -> KnapsackResult:
    """
    Optimize which roads to maintain given a budget.
    Uses knapsack to maximize road importance within budget.
    """
    items = roads_to_knapsack_items(graph, max_edges=max_edges)

    if algorithm == "greedy":
        return knapsack_greedy(items, budget, record_steps)
    else:
        return knapsack_01_dp(items, budget, record_steps)
