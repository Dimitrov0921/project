class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.__balance = balance
    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("error")
        self.__balance += amount
    def withdraw(self, amount):
        if amount > self.__balance:
            raise ValueError("error")
        self.__balance -= amount
        # үлдэгдлийг хувийн атрибутад хадгал
    def get_balance(self):
        return self.__balance
    def __str__(self):
        return f"{self.owner}: {self.__balance}T"
        
        


# Шалгаж үзэх
acc = BankAccount("Бат", 5000)
acc.deposit(2000)
acc.withdraw(1000)
print(acc)
try:
    acc.withdraw(999999)
except ValueError as e:
    print("Алдаа:", e)

