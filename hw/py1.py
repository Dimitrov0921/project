class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age 
        pass

    def bark(self):
        return f"{self.name}: Xav xav!"
        

    # human_age() методыг энд бич
    def human_age(self):
        return self.age * 7


# Шалгаж үзэх
d = Dog("Бобо", 3)
print(d.bark())
print(d.human_age())

