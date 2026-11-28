<BSclass Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y
    def __str__(self):
        return f"({self.x}, {self.y})"
    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)
    def __sub__(self, other):
        return Vector(self.x - other.x , self.y - other.y)
    def __mul__(self, other):
        return Vector(self.x * 3, self.y * 3 )
    def __eq__(self, other):
        if not isinstance(other, Vector):
            return False
        return self.x == other.x and self.y == other.y
    def length(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5
    


# Шалгаж үзэх
a = Vector(3, 4)
b = Vector(1, 2)
print(a + b)
print(a - b)
print(a * 2)
print(a == Vector(3, 4))
print(a.length())

