class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height
    def area(self):
        return self.height * self.width
    def perimeter(self):
        return 2 * ( self.width + self.height)
    def is_square(self):
        if self.width == self.height:
            return True 
        else:
            return False
    def scale(self, k):
        self.height *= k
        self.width *= k
        


# Шалгаж үзэх
r = Rectangle(5, 5)
print("Талбай:", r.area())
print("Периметр:", r.perimeter())
r.scale(2)
print("is_square", r.is_square()) 
print("Томруулсны дараа:", r.width, r.height)
